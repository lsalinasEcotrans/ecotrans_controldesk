// app/api/monitor/atrasos/route.ts
import { NextRequest, NextResponse } from "next/server"
import { llaveDeSesionMonitor, MONITOR_COOKIE } from "@/lib/monitor-session"

const FASTAPI_URL = process.env.FASTAPI_URL || "http://localhost:8000"

export async function POST(request: NextRequest) {
  const accessToken = request.cookies.get("access_token")?.value
  const extSecret = request.cookies.get("ext_secret")?.value
  const permiso = request.nextUrl.searchParams.get("permiso")

  const apiKey =
    request.headers.get("x-api-key") ||
    (!permiso &&
    (request.headers.get("x-monitor-view") === "tv" || !accessToken)
      ? llaveDeSesionMonitor(request.cookies.get(MONITOR_COOKIE)?.value)
      : null)

  if (!apiKey && !accessToken && !permiso) {
    return NextResponse.json({ detail: "No autenticado" }, { status: 401 })
  }

  try {
    const headers: Record<string, string> = {
      "Content-Type": "application/json",
    }
    if (apiKey) headers["x-api-key"] = apiKey
    if (accessToken) headers["Authorization"] = `Bearer ${accessToken}`
    if (extSecret) headers["Cookie"] = `ext_secret=${extSecret}`

    const url = `${FASTAPI_URL}/intranet/monitor/atrasos${
      permiso ? `?permiso=${encodeURIComponent(permiso)}` : ""
    }`

    const res = await fetch(url, {
      method: "POST",
      headers,
      body: JSON.stringify({}),
      cache: "no-store",
    })

    const data = await res.json()
    return NextResponse.json(data, { status: res.status })
  } catch {
    return NextResponse.json({ detail: "Error de conexión" }, { status: 502 })
  }
}
