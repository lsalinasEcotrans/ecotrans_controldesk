import { NextResponse } from "next/server"
import { fetchWithAuth } from "@/lib/fastapi"

export async function GET() {
  try {
    const respuesta = await fetchWithAuth(
      "/intranet/configuracion/gestion-tarifaria/clientes-vales"
    )
    return NextResponse.json(await respuesta.json(), {
      status: respuesta.status,
      headers: { "Cache-Control": "private, no-store" },
    })
  } catch (error) {
    if (error instanceof Error && error.message === "NOT_AUTHENTICATED") {
      return NextResponse.json({ detail: "No autenticado" }, { status: 401 })
    }
    return NextResponse.json(
      { detail: "No se pudo consultar el catálogo de clientes" },
      { status: 502 }
    )
  }
}
