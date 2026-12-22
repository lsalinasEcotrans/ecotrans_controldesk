import type { ModeloCarga, ModeloCargaListResponse } from "../types"

export async function fetchModelos(
  params?: {
    q?: string
    tipo?: string
    activo?: boolean
  },
  ambito: "sistema" | "cargas" = "sistema"
): Promise<ModeloCargaListResponse> {
  const search = new URLSearchParams()
  if (params?.q) search.set("q", params.q)
  if (params?.tipo) search.set("tipo", params.tipo)
  if (params?.activo !== undefined) search.set("activo", String(params.activo))

  const url = `/api/${ambito}/modelos-carga${search.toString() ? `?${search}` : ""}`
  const res = await fetch(url, { cache: "no-store" })
  if (!res.ok) {
    const err = await res.json().catch(() => ({}))
    throw new Error(err.detail || "Error al cargar modelos")
  }
  return res.json()
}

export async function fetchModelo(
  id: number,
  ambito: "sistema" | "cargas" = "sistema"
): Promise<ModeloCarga> {
  const res = await fetch(`/api/${ambito}/modelos-carga/${id}`, {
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

export type FormatoCarga = {
  configuracion?: {
    columnas: {
      campo: string
      titulo: string
      requerido: boolean
      validacion: string
      valor_exacto?: string | null
      tipo_libre?: "texto" | "fecha" | "hora" | "numero"
    }[]
  }
  id: number
  modelo_id: number
  version: number
  estado: "BORRADOR" | "PUBLICADO"
  created_at: string
  created_by: number | null
  published_at: string | null
  published_by: number | null
}

export type FormatosCargaResponse = {
  modelo_id: number
  formatos: FormatoCarga[]
  publicado: FormatoCarga | null
}

async function obtenerError(res: Response, mensaje: string): Promise<Error> {
  const data = await res.json().catch(() => ({}))
  return new Error(typeof data.detail === "string" ? data.detail : mensaje)
}

// Generar una nueva versión en BORRADOR
export async function generarFormato(modeloId: number): Promise<{
  id: number
  modelo_id: number
  version: number
  estado: "BORRADOR"
  mensaje: string
}> {
  const res = await fetch(
    `/api/sistema/modelos-carga/${modeloId}/formato/generar`,
    { method: "POST" }
  )

  if (!res.ok) {
    throw await obtenerError(res, "Error al generar formato")
  }

  return res.json()
}

// Consultar el historial de versiones
export async function consultarFormatos(
  modeloId: number
): Promise<FormatosCargaResponse> {
  const res = await fetch(`/api/sistema/modelos-carga/${modeloId}/formato`, {
    cache: "no-store",
  })

  if (!res.ok) {
    throw await obtenerError(res, "Error al consultar formatos")
  }

  return res.json()
}

// Publicar manualmente una versión
export async function publicarFormato(
  modeloId: number,
  version: number
): Promise<void> {
  const res = await fetch(
    `/api/sistema/modelos-carga/${modeloId}/formato/publicar`,
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ version }),
    }
  )

  if (!res.ok) {
    throw await obtenerError(res, "Error al publicar formato")
  }
}

// Descargar la última versión publicada
export async function descargarFormato(
  modeloId: number,
  ambito: "sistema" | "cargas" = "sistema"
): Promise<void> {
  const res = await fetch(
    `/api/${ambito}/modelos-carga/${modeloId}/formato/descargar`,
    { cache: "no-store" }
  )

  if (!res.ok) {
    throw await obtenerError(res, "Error al descargar formato")
  }

  const blob = await res.blob()
  const url = URL.createObjectURL(blob)

  const link = document.createElement("a")
  link.href = url
  const nombre = res.headers
    .get("content-disposition")
    ?.match(/filename\*=UTF-8''([^;]+)/i)?.[1]
  link.download = nombre ? decodeURIComponent(nombre) : "Plantilla_Modelo.xlsx"

  document.body.appendChild(link)
  link.click()
  link.remove()

  URL.revokeObjectURL(url)
}

export async function editarRequeridosFormato(
  modeloId: number,
  version: number,
  requeridos: Record<string, boolean>
): Promise<{ configuracion: NonNullable<FormatoCarga["configuracion"]> }> {
  const res = await fetch(`/api/sistema/modelos-carga/${modeloId}/formato`, {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ version, requeridos }),
  })
  if (!res.ok) throw await obtenerError(res, "Error al editar la versión")
  return res.json()
}
