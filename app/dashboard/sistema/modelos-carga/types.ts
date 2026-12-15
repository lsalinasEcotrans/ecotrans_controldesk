export type ModeloCarga = {
  id: number
  nombre: string
  descripcion: string | null
  tipo: "persistente" | "directo"
  convenio_id: number | null
  convenio_nombre: string | null
  convenio_account_code: string | null
  activo: boolean
  version: number
  tiene_formato_publicado?: boolean
  created_at: string
  updated_at: string
  created_by_nombre: string | null
}

export type ModeloCargaListResponse = {
  modelos: ModeloCarga[]
}
