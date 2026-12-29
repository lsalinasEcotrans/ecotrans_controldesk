import { NextRequest, NextResponse } from "next/server"
import { fetchWithAuth } from "@/lib/fastapi"

async function reenviar(
  request: NextRequest,
  {
    params,
  }: {
    params: Promise<{ clienteId: string; cargaId: string; detalle?: string[] }>
  }
) {
  const { clienteId, cargaId, detalle = [] } = await params
  const ruta = [clienteId, "cargas", cargaId, ...detalle].join("/")
  if (
    request.method === "POST"
      ? !/^[1-9]\d*\/cargas\/[1-9]\d*\/enviar$/.test(ruta)
      : !/^[1-9]\d*\/cargas\/[1-9]\d*(?:\/vales\/[1-9]\d*)?$/.test(ruta)
  ) {
    return NextResponse.json({ detail: "Ruta inválida" }, { status: 400 })
  }
  try {
    const secret = detalle.length
      ? request.cookies.get("ext_secret")?.value
      : undefined
    const respuesta = await fetchWithAuth(
      `/intranet/cargas/gestion-vales/${ruta}`,
      {
        method: request.method,
        headers: secret ? { Cookie: `ext_secret=${secret}` } : {},
      }
    )
    return NextResponse.json(await respuesta.json(), {
      status: respuesta.status,
      headers: { "Cache-Control": "private, no-store" },
    })
  } catch (error) {
    const sinSesion =
      error instanceof Error && error.message === "NOT_AUTHENTICATED"
    return NextResponse.json(
      {
        detail: sinSesion ? "No autenticado" : "No se pudo consultar la carga",
      },
      { status: sinSesion ? 401 : 502 }
    )
  }
}

export const GET = reenviar
export const POST = reenviar
