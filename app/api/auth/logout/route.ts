// app/api/auth/logout/route.ts
import { NextRequest, NextResponse } from "next/server"

const FASTAPI_URL = process.env.FASTAPI_URL || "http://localhost:8000"

export async function POST(request: NextRequest) {
  const accessToken = request.cookies.get("access_token")?.value

  let cookiesFastApi: string[] = []

  // ─── 1. Avisar a FastAPI para revocar sesión en BD ──
  if (accessToken) {
    try {
      const backend = await fetch(`${FASTAPI_URL}/intranet/auth/logout`, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${accessToken}`,
        },
        cache: "no-store",
      })
      cookiesFastApi = backend.headers.getSetCookie()
    } catch {
      // Aunque falle FastAPI, limpiamos cookies locales igual
    }
  }

  // ─── 2. Limpiar cookies ──────────────────────────────
  const response = NextResponse.json({ ok: true })

  response.cookies.delete({ name: "access_token", path: "/" })
  response.cookies.delete({ name: "ext_secret", path: "/" })

  for (const cookie of cookiesFastApi) {
    if (cookie.trim().startsWith("ext_secret=")) {
      response.headers.append("Set-Cookie", cookie)
    }
  }

  return response
}

export function GET(request: NextRequest) {
  const cookiesBorradas =
    !request.cookies.get("access_token")?.value &&
    !request.cookies.get("ext_secret")?.value

  return NextResponse.json(
    { cookiesBorradas },
    { headers: { "Cache-Control": "private, no-store" } }
  )
}
