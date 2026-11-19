// app/api/herramientas/directorio/route.ts
import { NextRequest, NextResponse } from "next/server"

const FASTAPI_URL = process.env.FASTAPI_URL || "http://localhost:8000"

export async function GET(request: NextRequest) {
  const token = request.cookies.get("access_token")?.value
  if (!token) {
    return NextResponse.json({ detail: "No autenticado" }, { status: 401 })
  }

  try {
    const res = await fetch(`${FASTAPI_URL}/intranet/herramientas/directorio`, {
      headers: { Authorization: `Bearer ${token}` },
      cache: "no-store",
    })
    const data = await res.json().catch(() => ({}))
    return NextResponse.json(data, { status: res.status })
  } catch {
    return NextResponse.json({ detail: "Error de conexión" }, { status: 502 })
  }
}
