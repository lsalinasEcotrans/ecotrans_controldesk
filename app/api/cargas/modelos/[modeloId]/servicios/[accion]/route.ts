import { NextRequest, NextResponse } from "next/server"
import { fetchWithAuth } from "@/lib/fastapi"

async function reenviar(
  request: NextRequest,
  { params }: { params: Promise<{ modeloId: string; accion: string }> }
) {
  const { modeloId, accion } = await params
  const consulta = request.method === "GET"
  if (
    !/^\d+$/.test(modeloId) ||
    Number(modeloId) <= 0 ||
    (consulta
      ? accion !== "pendientes" && !/^\d+$/.test(accion)
      : !["vista-previa", "revalidar", "guardar"].includes(accion))
  ) {
    return NextResponse.json(
      { detail: "Ruta de servicios inválida" },
      { status: 400 }
    )
  }
  const contentType = request.headers.get("content-type")
  if (!consulta && (!contentType || !request.body)) {
    return NextResponse.json(
      { detail: "Faltan los datos de la carga" },
      { status: 400 }
    )
  }

  try {
    const response = await fetchWithAuth(
      `/intranet/cargas/modelos/${modeloId}/servicios/${accion}`,
      consulta
        ? { method: "GET" }
        : ({
            method: "POST",
            headers: { "Content-Type": contentType },
            body: request.body,
            duplex: "half",
          } as RequestInit)
    )
    const data = await response
      .json()
      .catch(() => ({ detail: "Respuesta inválida de la API" }))
    return NextResponse.json(data, { status: response.status })
  } catch (error) {
    if (error instanceof Error && error.message === "NOT_AUTHENTICATED") {
      return NextResponse.json({ detail: "No autenticado" }, { status: 401 })
    }
    return NextResponse.json(
      { detail: "No se pudo conectar con la API" },
      { status: 502 }
    )
  }
}

export const POST = reenviar
export const GET = reenviar
