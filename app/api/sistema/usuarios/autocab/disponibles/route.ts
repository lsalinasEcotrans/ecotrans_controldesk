import { NextRequest, NextResponse } from "next/server"

const FASTAPI_URL = process.env.FASTAPI_URL || "http://localhost:8000"

export async function GET(request: NextRequest) {
  const token = request.cookies.get("access_token")?.value
  if (!token) {
    return NextResponse.json({ detail: "No autenticado" }, { status: 401 })
  }

  const extSecret = request.cookies.get("ext_secret")?.value
  const incluirBots =
    request.nextUrl.searchParams.get("incluir_bots") || "false"

  try {
    const res = await fetch(
      `${FASTAPI_URL}/intranet/sistema/usuarios/autocab/disponibles?incluir_bots=${incluirBots}`,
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
