import type { ModeloCarga, ModeloCargaListResponse } from "../types"

export async function fetchModelos(params?: {
  q?: string
  tipo?: string
  activo?: boolean
}): Promise<ModeloCargaListResponse> {
  const search = new URLSearchParams()
  if (params?.q) search.set("q", params.q)
  if (params?.tipo) search.set("tipo", params.tipo)
  if (params?.activo !== undefined) search.set("activo", String(params.activo))

  const url = `/api/sistema/modelos-carga${search.toString() ? `?${search}` : ""}`
  const res = await fetch(url, { cache: "no-store" })
  if (!res.ok) {
    const err = await res.json().catch(() => ({}))
    throw new Error(err.detail || "Error al cargar modelos")
  }
  return res.json()
}

export async function fetchModelo(id: number): Promise<ModeloCarga> {
  const res = await fetch(`/api/sistema/modelos-carga/${id}`, {
    cache: "no-store",
  })
  if (!res.ok) {
    const err = await res.json().catch(() => ({}))
    throw new Error(err.detail || "Error al cargar modelo")
  }
  return res.json()
}

export async function cambiarActivo(
  id: number,
  activo: boolean
): Promise<void> {
  const res = await fetch(`/api/sistema/modelos-carga/${id}/activo`, {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ activo }),
  })
  if (!res.ok) {
    const err = await res.json().catch(() => ({}))
    throw new Error(err.detail || "Error al cambiar estado")
  }
}
