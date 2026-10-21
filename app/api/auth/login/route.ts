// app/api/auth/login/route.ts
import { NextResponse } from "next/server"

const FASTAPI_URL = process.env.FASTAPI_URL || "http://localhost:8000"

export async function POST(request: Request) {
  let body: { username: string; password: string }

  try {
    body = await request.json()
  } catch {
    return NextResponse.json(
      { authenticated: false, message: "Solicitud inválida" },
      { status: 400 }
    )
  }

  // ─── 1. Llamar a FastAPI ─────────────────────────────
  let fastapiRes: Response
  try {
    fastapiRes = await fetch(`${FASTAPI_URL}/intranet/auth/login`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
      cache: "no-store",
    })
  } catch {
    return NextResponse.json(
      { authenticated: false, message: "No se pudo conectar con el servidor" },
      { status: 502 }
    )
  }

  const data = await fastapiRes.json().catch(() => ({}))

  // ─── 2. Manejar errores de FastAPI ────────────────────
  if (!fastapiRes.ok) {
    const message =
      typeof data?.detail === "string"
        ? data.detail
        : "Usuario o contraseña incorrectos"

    return NextResponse.json(
      { authenticated: false, message },
      { status: fastapiRes.status }
    )
  }

  // data = { user, access_token, expires_in }
  const { user, access_token, expires_in } = data

  // ─── 3. Preparar respuesta ───────────────────────────
  const response = NextResponse.json({
    authenticated: true,
    user,
    expires_in,
  })

  // ─── 4. Guardar JWT en cookie httpOnly ───────────────
  response.cookies.set({
    name: "access_token",
    value: access_token,
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    maxAge: expires_in,
    path: "/",
  })

  // ─── 5. Reenviar cookies de FastAPI (ext_secret) ─────
  // getSetCookie() devuelve el array real de Set-Cookie
  const setCookies =
    typeof fastapiRes.headers.getSetCookie === "function"
      ? fastapiRes.headers.getSetCookie()
      : []

  for (const cookie of setCookies) {
    // Ignorar si es access_token (ya lo reescribimos arriba)
    if (cookie.trim().startsWith("access_token=")) continue
    response.headers.append("set-cookie", cookie)
  }

  return response
}
