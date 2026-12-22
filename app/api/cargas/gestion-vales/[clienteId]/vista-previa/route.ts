import { NextRequest, NextResponse } from "next/server"
import { fetchWithAuth } from "@/lib/fastapi"

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ clienteId: string }> }
) {
  const { clienteId } = await params
  if (!/^[1-9]\d*$/.test(clienteId)) {
    return NextResponse.json({ detail: "Cliente inválido" }, { status: 400 })
  }
  const contentType = request.headers.get("content-type")
  if (!request.body || !contentType?.startsWith("multipart/form-data;")) {
    return NextResponse.json(
      { detail: "Selecciona un archivo Excel" },
      { status: 400 }
    )
  }
  try {
    const respuesta = await fetchWithAuth(
      `/intranet/cargas/gestion-vales/${clienteId}/vista-previa`,
      {
        method: "POST",
        headers: { "Content-Type": contentType },
        body: request.body,
        duplex: "half",
      } as RequestInit
    )
    return NextResponse.json(await respuesta.json(), {
      status: respuesta.status,
    })
  } catch (error) {
    if (error instanceof Error && error.message === "NOT_AUTHENTICATED") {
      return NextResponse.json({ detail: "No autenticado" }, { status: 401 })
    }
    return NextResponse.json(
      { detail: "No se pudo analizar la planilla" },
      { status: 502 }
    )
  }
}
