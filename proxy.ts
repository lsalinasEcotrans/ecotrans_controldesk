// proxy.ts
import { NextRequest, NextResponse } from "next/server"

export function proxy(request: NextRequest) {
  const token = request.cookies.get("access_token")?.value
  const extSecret = request.cookies.get("ext_secret")?.value

  const isProtected = request.nextUrl.pathname.startsWith("/dashboard")
  const isLoginPage = request.nextUrl.pathname === "/login"

  // 🔑 ext_secret huérfano (sin JWT) → limpiar
  if (!token && extSecret) {
    const url = request.nextUrl.clone()
    url.pathname = isProtected ? "/login" : url.pathname
    const response = NextResponse.redirect(url)
    response.cookies.delete("ext_secret")
    return response
  }

  // Sin token en ruta protegida → al login
  if (isProtected && !token) {
    const url = request.nextUrl.clone()
    url.pathname = "/login"
    return NextResponse.redirect(url)
  }

  // Con token en /login → al dashboard
  if (isLoginPage && token) {
    const url = request.nextUrl.clone()
    url.pathname = "/dashboard"
    return NextResponse.redirect(url)
  }

  return NextResponse.next()
}

export const config = {
  matcher: ["/dashboard/:path*", "/login"],
}
