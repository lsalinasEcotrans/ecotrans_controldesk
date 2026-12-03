import { NextRequest, NextResponse } from "next/server"

const FASTAPI_URL = process.env.FASTAPI_URL || "http://localhost:8000"

export async function GET(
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
      `${FASTAPI_URL}/intranet/sistema/modelos-carga/${id}/formato/descargar`,
      {
        headers: { Authorization: `Bearer ${token}` },
        cache: "no-store",
      }
    )

    if (!res.ok) {
      const data = await res.json().catch(() => ({}))
      return NextResponse.json(data, { status: res.status })
    }

    const archivo = await res.arrayBuffer()

    return new NextResponse(archivo, {
      status: 200,
      headers: {
        "Content-Type":
          "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
        "Content-Disposition":
          res.headers.get("content-disposition") ??
          `attachment; filename="formato_modelo_${id}.xlsx"`,
        "Cache-Control": "no-store",
      },
    })
  } catch {
    return NextResponse.json({ detail: "Error de conexión" }, { status: 502 })
  }
}
