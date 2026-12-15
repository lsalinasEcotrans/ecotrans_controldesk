import { NextRequest, NextResponse } from "next/server"
import { cookies } from "next/headers"

const API_URL = process.env.FASTAPI_URL ?? "http://localhost:8000"

// ============================================================
// LISTAR PASAJEROS
// ============================================================

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ modeloId: string }> }
) {
  const { modeloId } = await params

  if (
    !/^\d+$/.test(modeloId) ||
    !Number.isSafeInteger(Number(modeloId)) ||
    Number(modeloId) <= 0
  ) {
    return NextResponse.json(
      { detail: "ID de modelo inválido" },
      { status: 400 }
    )
  }

  const token = (await cookies()).get("access_token")?.value

  if (!token) {
    return NextResponse.json({ detail: "No autenticado" }, { status: 401 })
  }

  try {
    const url = new URL(
      `${API_URL}/intranet/cargas/modelos/${modeloId}/pasajeros`
    )

    // Reenviar filtros al backend.
    const filtros = ["q", "activo", "limit", "offset"]

    for (const filtro of filtros) {
      const valor = request.nextUrl.searchParams.get(filtro)

      if (valor !== null && valor !== "") {
        url.searchParams.set(filtro, valor)
      }
    }

    const response = await fetch(url.toString(), {
      method: "GET",
      headers: {
        Authorization: `Bearer ${token}`,
        Accept: "application/json",
      },
      cache: "no-store",
    })

    const data = await response.json()

    return NextResponse.json(data, {
      status: response.status,
    })
  } catch {
    return NextResponse.json(
      { detail: "No se pudo conectar con FastAPI" },
      { status: 502 }
    )
  }
}

// ============================================================
// CREAR PASAJERO
// ============================================================

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ modeloId: string }> }
) {
  const { modeloId } = await params

  if (
    !/^\d+$/.test(modeloId) ||
    !Number.isSafeInteger(Number(modeloId)) ||
    Number(modeloId) <= 0
  ) {
    return NextResponse.json(
      { detail: "ID de modelo inválido" },
      { status: 400 }
    )
  }

  const token = (await cookies()).get("access_token")?.value

  if (!token) {
    return NextResponse.json({ detail: "No autenticado" }, { status: 401 })
  }

  let body: unknown

  try {
    body = await request.json()
  } catch {
    return NextResponse.json({ detail: "JSON inválido" }, { status: 400 })
  }

  try {
    const response = await fetch(
      `${API_URL}/intranet/cargas/modelos/${modeloId}/pasajeros`,
      {
        method: "POST",
        headers: {
          Authorization: `Bearer ${token}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify(body),
        cache: "no-store",
      }
    )

    const data = await response.json()

    return NextResponse.json(data, {
      status: response.status,
    })
  } catch {
    return NextResponse.json(
      { detail: "No se pudo conectar con FastAPI" },
      { status: 502 }
    )
  }
}
