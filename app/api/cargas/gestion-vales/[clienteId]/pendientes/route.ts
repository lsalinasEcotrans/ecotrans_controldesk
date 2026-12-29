import { NextRequest, NextResponse } from "next/server"
import { fetchWithAuth } from "@/lib/fastapi"

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ clienteId: string }> }
) {
  const { clienteId } = await params
  if (!/^[1-9]\d*$/.test(clienteId)) {
    return NextResponse.json({ detail: "Cliente inválido" }, { status: 400 })
  }
  const todos = request.nextUrl.searchParams.get("todos") === "true"
  try {
    const respuesta = await fetchWithAuth(
      `/intranet/cargas/gestion-vales/${clienteId}/pendientes?todos=${todos}`,
      { method: "GET" }
    )
    return NextResponse.json(await respuesta.json(), {
      status: respuesta.status,
    })
  } catch (error) {
    if (error instanceof Error && error.message === "NOT_AUTHENTICATED") {
      return NextResponse.json({ detail: "No autenticado" }, { status: 401 })
    }
    return NextResponse.json(
      { detail: "No se pudo consultar las cargas" },
      { status: 502 }
    )
  }
}
