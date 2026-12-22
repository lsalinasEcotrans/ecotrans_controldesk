import { NextRequest, NextResponse } from "next/server"
import { fetchWithAuth } from "@/lib/fastapi"

async function reenviar(request: NextRequest) {
  const id = request.nextUrl.searchParams.get("id") ?? ""
  if (request.method === "PATCH" && !/^[1-9]\d*$/.test(id))
    return NextResponse.json({ detail: "Categoría inválida" }, { status: 400 })
  try {
    const res = await fetchWithAuth(
      "/intranet/configuracion/categorias-novedades" +
        (request.method === "PATCH" ? "/" + id : ""),
      request.method === "GET"
        ? {}
        : {
            method: request.method,
            headers: { "Content-Type": "application/json" },
            body: await request.text(),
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
          : "No se pudo conectar con el catálogo",
      },
      { status: sinSesion ? 401 : 502 }
    )
  }
}
export const GET = reenviar
export const POST = reenviar
export const PATCH = reenviar
