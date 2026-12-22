import { NextRequest, NextResponse } from "next/server"
import { fetchWithAuth } from "@/lib/fastapi"

export async function GET(request: NextRequest) {
  try {
    const query = request.nextUrl.searchParams.toString()
    const res = await fetchWithAuth(
      "/intranet/locucion/turnos" + (query ? "?" + query : "")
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
          : "No se pudo consultar el historial de turnos",
      },
      { status: sinSesion ? 401 : 502 }
    )
  }
}
