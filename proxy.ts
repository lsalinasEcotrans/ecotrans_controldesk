// proxy.ts
import { NextRequest, NextResponse } from "next/server"
import {
  emitirSesionMonitor,
  MONITOR_COOKIE,
  MONITOR_SESSION_SECONDS,
} from "./lib/monitor-session"

export function proxy(request: NextRequest) {
  const { pathname, searchParams } = request.nextUrl
  if (pathname === "/tv-tabs" || pathname === "/tv") {
    const permiso = searchParams.get("permiso")
    if (permiso === null || request.method !== "GET") return NextResponse.next()

    const sesion = emitirSesionMonitor(permiso)
    const headers = {
      "Cache-Control": "private, no-store",
      "Referrer-Policy": "no-referrer",
    }
    if (!sesion) {
      return new NextResponse("Enlace de monitor inválido o sin configurar.", {
        status: 403,
        headers,
      })
    }

    const destino = request.nextUrl.clone()
    destino.searchParams.delete("permiso")
    const response = NextResponse.redirect(destino, { headers })
    response.cookies.set(MONITOR_COOKIE, sesion, {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      path: "/api/monitor",
      maxAge: MONITOR_SESSION_SECONDS,
    })
    return response
  }

  const token = request.cookies.get("access_token")?.value
  const extSecret = request.cookies.get("ext_secret")?.value

  const isProtected = request.nextUrl.pathname.startsWith("/dashboard")

  if (!token) {
    const url = request.nextUrl.clone()
    url.pathname = "/login"
    const response = isProtected
      ? NextResponse.redirect(url)
      : NextResponse.next()

    if (extSecret) response.cookies.delete("ext_secret")
    return response
  }

  return NextResponse.next()
}

export const config = {
  matcher: ["/dashboard/:path*", "/login", "/tv-tabs", "/tv"],
}
