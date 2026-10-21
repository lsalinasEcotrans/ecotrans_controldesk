// app/api/auth/me/route.ts
import { NextRequest, NextResponse } from "next/server"

const FASTAPI_URL = process.env.FASTAPI_URL || "http://localhost:8000"

export async function GET(request: NextRequest) {
  const accessToken = request.cookies.get("access_token")?.value

  if (!accessToken) {
    return NextResponse.json({ message: "No autenticado" }, { status: 401 })
  }

  let fastapiRes: Response
  try {
    fastapiRes = await fetch(`${FASTAPI_URL}/intranet/auth/me`, {
      headers: {
        Authorization: `Bearer ${accessToken}`,
      },
      cache: "no-store",
    })
  } catch {
    return NextResponse.json(
      { message: "No se pudo conectar con el servidor" },
      { status: 502 }
    )
  }

  const data = await fastapiRes.json().catch(() => ({}))

  return NextResponse.json(data, { status: fastapiRes.status })
}
