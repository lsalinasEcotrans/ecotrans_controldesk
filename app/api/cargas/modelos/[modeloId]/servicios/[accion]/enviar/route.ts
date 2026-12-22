import { NextRequest, NextResponse } from "next/server"
import { fetchWithAuth } from "@/lib/fastapi"

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ modeloId: string; accion: string }> }
) {
  const { modeloId, accion: cargaId } = await params
  if (!/^[1-9]\d*$/.test(modeloId) || !/^[1-9]\d*$/.test(cargaId)) {
    return NextResponse.json({ detail: "Carga inválida" }, { status: 400 })
  }

  const extSecret = request.cookies.get("ext_secret")?.value
  if (!extSecret) {
    return NextResponse.json(
      { detail: "Requiere sesión activa en Autocab" },
      { status: 401 }
    )
  }

  try {
    const response = await fetchWithAuth(
      `/intranet/cargas/modelos/${modeloId}/servicios/${cargaId}/enviar`,
      { method: "POST", headers: { Cookie: `ext_secret=${extSecret}` } }
    )
    const data = await response.json()
    return NextResponse.json(data, { status: response.status })
  } catch (error) {
    if (error instanceof Error && error.message === "NOT_AUTHENTICATED") {
      return NextResponse.json({ detail: "No autenticado" }, { status: 401 })
    }
    return NextResponse.json(
      {
        detail: "No se pudo confirmar el envío. Revisa el estado de la carga.",
      },
      { status: 502 }
    )
  }
}
