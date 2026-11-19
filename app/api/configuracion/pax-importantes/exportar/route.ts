import { NextRequest, NextResponse } from "next/server"

const FASTAPI_URL = process.env.FASTAPI_URL || "http://localhost:8000"

export async function GET(request: NextRequest) {
  const token = request.cookies.get("access_token")?.value
  if (!token) {
    return NextResponse.json({ detail: "No autenticado" }, { status: 401 })
  }

  try {
    const res = await fetch(
      `${FASTAPI_URL}/intranet/configuracion/pax-importantes/exportar`,
      {
        headers: { Authorization: `Bearer ${token}` },
        cache: "no-store",
      }
    )

    if (!res.ok) {
      return NextResponse.json(
        { detail: "Error al exportar" },
        { status: res.status }
      )
    }

    // Reenviar el CSV con las cabeceras correctas
    const blob = await res.blob()
    return new NextResponse(blob, {
      headers: {
        "Content-Type": "text/csv",
        "Content-Disposition": "attachment; filename=pasajeros_importantes.csv",
      },
    })
  } catch {
    return NextResponse.json({ detail: "Error de conexión" }, { status: 502 })
  }
}
