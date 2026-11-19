// app/api/configuracion/empresas/route.ts
import { NextRequest, NextResponse } from "next/server"

const FASTAPI_URL = process.env.FASTAPI_URL || "http://localhost:8000"

export async function GET(request: NextRequest) {
  const token = request.cookies.get("access_token")?.value
  const extSecret = request.cookies.get("ext_secret")?.value
  const q = request.nextUrl.searchParams.get("q") || ""

  if (!token) {
    return NextResponse.json({ detail: "No autenticado" }, { status: 401 })
  }

  try {
    const res = await fetch(
      `${FASTAPI_URL}/intranet/configuracion/empresas?q=${encodeURIComponent(q)}`,
      {
        headers: {
          Authorization: `Bearer ${token}`,
          ...(extSecret ? { Cookie: `ext_secret=${extSecret}` } : {}),
        },
        cache: "no-store",
      }
    )
    const data = await res.json().catch(() => ({}))
    return NextResponse.json(data, { status: res.status })
  } catch {
    return NextResponse.json({ detail: "Error de conexión" }, { status: 502 })
  }
}
