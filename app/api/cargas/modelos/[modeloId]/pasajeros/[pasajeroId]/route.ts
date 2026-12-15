import { NextRequest, NextResponse } from "next/server"
import { fetchWithAuth } from "@/lib/fastapi"

type Contexto = { params: Promise<{ modeloId: string; pasajeroId: string }> }

async function reenviar(request: NextRequest, { params }: Contexto) {
  const { modeloId, pasajeroId } = await params
  const idsValidos = [modeloId, pasajeroId].every(
    (id) => /^\d+$/.test(id) && Number.isSafeInteger(Number(id)) && Number(id) > 0
  )
  if (!idsValidos) {
    return NextResponse.json({ detail: "Identificador inválido" }, { status: 400 })
  }

  try {
    const response = await fetchWithAuth(
      `/intranet/cargas/modelos/${modeloId}/pasajeros/${pasajeroId}`,
      {
        method: request.method,
        ...(request.method === "PUT" || request.method === "PATCH"
          ? { headers: { "Content-Type": "application/json" }, body: await request.text() }
          : {}),
      }
    )
    const data = await response.json()
    return NextResponse.json(data, { status: response.status })
  } catch (error) {
    if (error instanceof Error && error.message === "NOT_AUTHENTICATED") {
      return NextResponse.json({ detail: "No autenticado" }, { status: 401 })
    }
    return NextResponse.json({ detail: "No se pudo conectar con FastAPI" }, { status: 502 })
  }
}

export const GET = reenviar
export const PUT = reenviar
export const DELETE = reenviar
export const PATCH = reenviar
