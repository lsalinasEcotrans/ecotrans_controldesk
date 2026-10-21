// lib/fastapi.ts
import { cookies } from "next/headers"

const FASTAPI_URL = process.env.FASTAPI_URL || "http://localhost:8000"

export async function fetchWithAuth(
  path: string,
  init: RequestInit = {}
): Promise<Response> {
  const cookieStore = await cookies()
  const token = cookieStore.get("access_token")?.value

  if (!token) {
    throw new Error("NOT_AUTHENTICATED")
  }

  return fetch(`${FASTAPI_URL}${path}`, {
    ...init,
    headers: {
      ...init.headers,
      Authorization: `Bearer ${token}`,
    },
    cache: "no-store",
  })
}
