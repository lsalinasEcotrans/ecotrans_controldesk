import { NextRequest, NextResponse } from "next/server"
import { fetchWithAuth } from "@/lib/fastapi"

async function reenviar(request: NextRequest) {
  const recurso = request.nextUrl.searchParams.get("recurso") ?? ""
  const escritura = request.method !== "GET"
  const edicion = request.method === "PATCH"
  const id = request.nextUrl.searchParams.get("id") ?? ""
  if (edicion && !/^[1-9]\d*$/.test(id)) {
    return NextResponse.json({ detail: "Registro inválido" }, { status: 400 })
  }
  if (escritura && !["clientes", "tarifas", "asignaciones"].includes(recurso)) {
    return NextResponse.json({ detail: "Recurso inválido" }, { status: 400 })
  }

  try {
    const respuesta = await fetchWithAuth(
      `/intranet/configuracion/gestion-tarifaria${escritura ? "/" + recurso : ""}${edicion ? "/" + id : ""}`,
      escritura
        ? {
            method: request.method,
            headers: { "Content-Type": "application/json" },
            body: await request.text(),
          }
        : {}
    )
    return NextResponse.json(await respuesta.json(), {
      status: respuesta.status,
      headers: { "Cache-Control": "private, no-store" },
    })
  } catch (error) {
    if (error instanceof Error && error.message === "NOT_AUTHENTICATED") {
      return NextResponse.json({ detail: "No autenticado" }, { status: 401 })
    }
    return NextResponse.json(
      { detail: "No se pudo conectar con la API tarifaria" },
      { status: 502 }
    )
  }
}

export const GET = reenviar
export const POST = reenviar

export const PATCH = reenviar
