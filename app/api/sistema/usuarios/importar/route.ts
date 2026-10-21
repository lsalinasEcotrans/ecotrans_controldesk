import { NextRequest, NextResponse } from "next/server"

const FASTAPI_URL = process.env.FASTAPI_URL || "http://localhost:8000"

export async function POST(request: NextRequest) {
  const token = request.cookies.get("access_token")?.value
  if (!token) {
    return NextResponse.json({ detail: "No autenticado" }, { status: 401 })
  }

  // ⚠️ Reenviar ext_secret al backend (cookie httpOnly → header)
  const extSecret = request.cookies.get("ext_secret")?.value
  const body = await request.json().catch(() => ({}))

  try {
    const res = await fetch(
      `${FASTAPI_URL}/intranet/sistema/usuarios/importar`,
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
          ...(extSecret ? { Cookie: `ext_secret=${extSecret}` } : {}),
        },
        body: JSON.stringify(body),
        cache: "no-store",
      }
    )
    const data = await res.json().catch(() => ({}))
    return NextResponse.json(data, { status: res.status })
  } catch {
    return NextResponse.json({ detail: "Error de conexión" }, { status: 502 })
  }
}
