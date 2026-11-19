// app/dashboard/configuracion/pax-importantes/types.ts
export type PaxImportante = {
  id: number
  nombre: string
  telefono: string
  cargo: string | null
  empresa: string | null
  estado: "ACTIVO" | "INACTIVO"
  creado_en: string
  actualizado_en: string
  empresa_codigo: string | null
}

export type PaxFormData = {
  nombre: string
  telefono: string
  cargo: string
  empresa: string
  empresa_codigo: string
}
