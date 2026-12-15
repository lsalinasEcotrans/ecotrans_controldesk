import { NextRequest, NextResponse } from "next/server"

const FASTAPI_URL = process.env.FASTAPI_URL || "http://localhost:8000"

async function reenviar(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const token = request.cookies.get("access_token")?.value

  if (!token) {
    return NextResponse.json({ detail: "No autenticado" }, { status: 401 })
  }

  const { id } = await params

  try {
    const res = await fetch(
      `${FASTAPI_URL}/intranet/sistema/modelos-carga/${id}/formato`,
      {
        method: request.method,
        headers: {
          Authorization: `Bearer ${token}`,
          "Content-Type": "application/json",
        },
        body: request.method === "PATCH" ? await request.text() : undefined,
        cache: "no-store",
      }
    )

    const data = await res.json().catch(() => ({}))
    return NextResponse.json(data, { status: res.status })
  } catch {
    return NextResponse.json({ detail: "Error de conexión" }, { status: 502 })
  }
}

export const GET = reenviar
export const PATCH = reenviar
