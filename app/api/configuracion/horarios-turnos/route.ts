import { NextRequest, NextResponse } from "next/server"
import { fetchWithAuth } from "@/lib/fastapi"

async function reenviar(request: NextRequest) {
  try {
    const res = await fetchWithAuth(
      "/intranet/configuracion/horarios-turnos",
      request.method === "POST"
        ? {
            method: "POST",
            headers: { "Content-Type": "application/json" },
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
          : "No se pudo conectar con la API de horarios",
      },
      { status: sinSesion ? 401 : 502 }
    )
  }
}

export const GET = reenviar
export const POST = reenviar
