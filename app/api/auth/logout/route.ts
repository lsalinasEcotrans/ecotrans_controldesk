// app/api/auth/logout/route.ts
import { NextRequest, NextResponse } from "next/server"

const FASTAPI_URL = process.env.FASTAPI_URL || "http://localhost:8000"

export async function POST(request: NextRequest) {
  const accessToken = request.cookies.get("access_token")?.value

  // ─── 1. Avisar a FastAPI para revocar sesión en BD ──
  if (accessToken) {
    try {
      await fetch(`${FASTAPI_URL}/intranet/auth/logout`, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${accessToken}`,
        },
        cache: "no-store",
      })
    } catch {
      // Aunque falle FastAPI, limpiamos cookies locales igual
    }
  }

  // ─── 2. Limpiar cookies ──────────────────────────────
  const response = NextResponse.json({ ok: true })

  response.cookies.delete("access_token")
  response.cookies.delete("ext_secret")

  return response
}
