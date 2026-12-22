import { NextRequest, NextResponse } from "next/server"
import { fetchWithAuth } from "@/lib/fastapi"

async function reenviar(
  request: NextRequest,
  context: { params: Promise<{ ruta: string[] }> }
) {
  const { ruta } = await context.params
  const path = ruta.join("/")
  const get = request.method === "GET"
  const permitido = get
    ? /^(categorias|catalogos\/(convenios|moviles|conductores)|novedades\/(pendientes|[1-9]\d*))$/.test(
        path
      )
    : /^novedades\/[1-9]\d*\/seguimientos$/.test(path)
  if (!permitido)
    return NextResponse.json({ detail: "Ruta inválida" }, { status: 404 })
  const extSecret = request.cookies.get("ext_secret")?.value
  try {
    const query = new URLSearchParams(request.nextUrl.searchParams)
    query.delete("permiso")
    const res = await fetchWithAuth(
      `/intranet/locucion/${path}${query.size ? "?" + query.toString() : ""}`,
      {
        method: request.method,
        headers: {
          "Content-Type": "application/json",
          ...(path.startsWith("catalogos/") && extSecret
            ? { Cookie: `ext_secret=${extSecret}` }
            : {}),
        },
        ...(get ? {} : { body: await request.text() }),
      }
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
          : "No se pudo conectar con Locución",
      },
      { status: sinSesion ? 401 : 502 }
    )
  }
}
export const GET = reenviar
export const POST = reenviar
