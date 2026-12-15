import { NextRequest, NextResponse } from "next/server"
import { fetchWithAuth } from "@/lib/fastapi"

async function reenviar(
  request: NextRequest,
  { params }: { params: Promise<{ modeloId: string }> }
) {
  const { modeloId } = await params
  if (!/^\d+$/.test(modeloId) || !Number.isSafeInteger(Number(modeloId)) || Number(modeloId) <= 0) {
    return NextResponse.json({ detail: "ID de modelo inválido" }, { status: 400 })
  }

  const contentType = request.headers.get("content-type")
  const subir = request.method === "POST"
  if (subir && (!contentType?.startsWith("multipart/form-data") || !request.body)) {
    return NextResponse.json({ detail: "Selecciona un archivo Excel." }, { status: 400 })
  }

  try {
    const response = await fetchWithAuth(
      `/intranet/cargas/modelos/${modeloId}/pasajeros/importacion/vista-previa`,
      subir
        ? ({
            method: "POST",
            headers: { "Content-Type": contentType! },
            body: request.body,
            duplex: "half",
          } as RequestInit)
        : { method: "GET" }
    )
    return NextResponse.json(await response.json(), { status: response.status })
  } catch (error) {
    if (error instanceof Error && error.message === "NOT_AUTHENTICATED") {
      return NextResponse.json({ detail: "No autenticado" }, { status: 401 })
    }
    return NextResponse.json({ detail: "No se pudo preparar el Excel." }, { status: 502 })
  }
}

export const GET = reenviar
export const POST = reenviar
