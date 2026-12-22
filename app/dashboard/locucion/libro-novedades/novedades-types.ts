export type EstadoNovedad = "PENDIENTE" | "EN_GESTION" | "RESUELTA"
export type Prioridad = "NORMAL" | "ALTA" | "CRITICA"
export type Tipo = "INFORMATIVA" | "SEGUIMIENTO"
export type Categoria = {
  id: number
  nombre: string
  descripcion: string
  icono: string
  orden: number
  activo: boolean | number
}
export type CatalogoItem = { id: number; nombre: string; codigo: string }
export type Seguimiento = {
  id: number
  novedad_id: number
  version: number
  turno_id: number
  autor: string
  turno_nombre: string
  descripcion: string
  estado_anterior: EstadoNovedad | null
  estado_nuevo: EstadoNovedad | null
  created_at: string
}
export type Novedad = {
  id: number
  turno_origen_id: number
  turno_nombre: string
  fecha_operacional: string
  es_entrega?: boolean | number
  categoria_id: number
  categoria: string
  icono: string
  autor: string
  asunto: string
  descripcion: string
  tipo: Tipo
  prioridad: Prioridad
  estado: EstadoNovedad | null
  version: number
  created_at: string
  updated_at: string
  convenio_nombre: string | null
  convenio_account_code: string | null
  conductor_nombre: string | null
  reserva_autocab: string | null
  moviles: { id: number; nombre: string }[]
  seguimientos: Seguimiento[]
}
export type Bitacora = {
  recepciones_completadas: {
    id: number
    confirmado_at: string
    nombre: string
  }[]
  novedades: Novedad[]
  participaciones: {
    id: number
    entrada_at: string
    salida_at: string | null
    salida_motivo: "CIERRE_TURNO" | "REGULARIZACION" | null
    usuario_id: number
    nombre: string
  }[]
}
export const ESTADOS: Record<EstadoNovedad, string> = {
  PENDIENTE: "Pendiente",
  EN_GESTION: "En gestión",
  RESUELTA: "Resuelta",
}
export const PRIORIDADES: Record<Prioridad, string> = {
  NORMAL: "Normal",
  ALTA: "Alta",
  CRITICA: "Crítica",
}
