import { NextRequest, NextResponse } from "next/server"
import { fetchWithAuth } from "@/lib/fastapi"

async function reenviar(
  request: NextRequest,
  context: { params: Promise<{ accion: string[] }> }
) {
  const { accion } = await context.params
  const ruta = accion.join("/")
  const valida =
    request.method === "GET"
      ? ["actual", "operadores"].includes(ruta) ||
        /^[1-9]\d*(?:\/(novedades|recepcion|control-recepcion|resumen-cierre))?$/.test(
          ruta
        )
      : ruta === "iniciar" ||
        /^[1-9]\d*\/(incorporarme|participantes|salir|novedades|finalizar)$/.test(
          ruta
        ) ||
        /^[1-9]\d*\/recepcion\/[1-9]\d*\/confirmar$/.test(ruta)
  if (!valida)
    return NextResponse.json({ detail: "Ruta inválida" }, { status: 404 })
  try {
    const res = await fetchWithAuth(
      `/intranet/locucion/turnos/${ruta}`,
      request.method === "POST"
        ? {
            method: "POST",
            headers: {
              "Content-Type": "application/json",
              ...(ruta.endsWith("/novedades") &&
              request.cookies.get("ext_secret")?.value
                ? {
                    Cookie: `ext_secret=${request.cookies.get("ext_secret")?.value}`,
                  }
                : {}),
            },
            body: await request.text(),
          }
        : {}
    )
    return new NextResponse(await res.text(), {
      status: res.status,
      headers: {
        "Content-Type": "application/json",
        "Cache-Control": "private, no-store",
      },
    })
  } catch (error) {
    const sinSesion =
      error instanceof Error && error.message === "NOT_AUTHENTICATED"
    return NextResponse.json(
      {
        detail: sinSesion
          ? "No autenticado"
          : "No se pudo conectar con la API de turnos",
      },
      { status: sinSesion ? 401 : 502 }
    )
  }
}

export const GET = reenviar
export const POST = reenviar
