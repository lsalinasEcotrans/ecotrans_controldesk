// proxy.ts
import { NextRequest, NextResponse } from "next/server"

export function proxy(request: NextRequest) {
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
  matcher: ["/dashboard/:path*", "/login"],
}
