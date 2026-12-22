import { NextRequest, NextResponse } from "next/server"
import { fetchWithAuth } from "@/lib/fastapi"

export async function GET(request: NextRequest) {
  const antesDe = request.nextUrl.searchParams.get("antes_de") ?? "0"
  if (!/^\d+$/.test(antesDe)) {
    return NextResponse.json({ detail: "Página inválida" }, { status: 400 })
  }

  try {
    const respuesta = await fetchWithAuth(
      `/intranet/cargas/modelos/historial?antes_de=${antesDe}`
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
      { detail: "No se pudo consultar el historial" },
      { status: 502 }
    )
  }
}
