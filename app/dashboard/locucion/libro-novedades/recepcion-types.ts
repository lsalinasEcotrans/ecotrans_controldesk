import type { Novedad, Prioridad, EstadoNovedad } from "./novedades-types"
import type { Turno } from "./turnos-types"

export type ResumenRecepcion = {
  total: number
  confirmadas: number
  pendientes: number
  completada: boolean
}
export type Traspaso = {
  novedad: Novedad
  novedad_id: number
  version_requerida: number
  tipo_recepcion:
    "TURNO_ANTERIOR" | "PENDIENTE_ANTERIOR" | "SEGUIMIENTO" | "ENTREGA"
  confirmado_at: string | null
}
export type Recepcion = {
  turno_anterior: {
    id: number
    nombre: string
    fecha_operacional: string
    inicio_programado: string
    termino_programado: string
  } | null
  resumen: ResumenRecepcion
  novedades: Traspaso[]
}
export type LecturaControl = {
  novedad_id: number
  version_requerida: number
  asunto: string
  prioridad: Prioridad
  estado: EstadoNovedad | null
  confirmado_at: string | null
}
export type ParticipanteControl = {
  usuario_id: number
  nombre: string
  incorporado_at: string
  activo: boolean | number
  total: number
  confirmadas: number
  completada: boolean
  ultima_lectura: string | null
  novedades: LecturaControl[]
  historial: {
    novedad_id: number
    version_requerida: number
    confirmado_at: string | null
  }[]
}
export type ControlRecepcion = {
  turno: Turno
  participantes: ParticipanteControl[]
}
