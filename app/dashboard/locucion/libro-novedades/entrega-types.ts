import type { Turno } from "./turnos-types"
import type { EstadoNovedad, Prioridad, Tipo } from "./novedades-types"
import type {
  ParticipanteControl,
  ResumenRecepcion,
  Traspaso,
} from "./recepcion-types"

export type PendienteEntrega = {
  id: number
  asunto: string
  tipo: Tipo
  prioridad: Prioridad
  turno_origen_id: number
  convenio_nombre: string | null
  version: number
  estado: EstadoNovedad | null
}
export type ResumenCierre = {
  novedades: number
  informativas: number
  resueltas: number
  pendientes_originadas: number
  pendientes_traspaso: PendienteEntrega[]
  participantes: {
    usuario_id: number
    nombre: string
    activo: boolean | number
    recepcion: ResumenRecepcion
  }[]
  recepcion_completada: number
}
export type PreviaCierre = {
  turno: Turno
  regularizacion: boolean
  resumen: ResumenCierre
  revision: string
  ahora: string
}
export type Entrega = {
  id: number
  turno_id: number
  tipo: "CIERRE" | "REGULARIZACION"
  nota: string | null
  novedad_id: number | null
  corte_operacional: string
  resumen: ResumenCierre
  creado_por: number
  autor: string
  created_at: string
}
export type FilaHistorial = Turno & {
  entrega_tipo: Entrega["tipo"] | null
  novedades: number
  pendientes: number
  participantes: number
  recepciones_completadas: number
  requerimientos: number
}
export type HistorialTurnos = {
  total: number
  turnos: FilaHistorial[]
  ahora: string
}
export type DetalleTurno = {
  turno: Turno
  entrega: Entrega | null
  resumen: ResumenCierre
  recepcion: ParticipanteControl[]
  puede_regularizar: boolean
  recibidas: {
    novedad_id: number
    tipo_recepcion: Traspaso["tipo_recepcion"]
    version_requerida: number
    asunto: string
    turno_origen_id: number
  }[]
  traspasadas: {
    novedad_id: number
    turno_receptor_id: number
    version_requerida: number
    tipo_recepcion: Traspaso["tipo_recepcion"]
    nombre: string
    fecha_operacional: string
    asunto: string
  }[]
}
export const ESTADOS_TURNO = {
  EN_CURSO: "En curso",
  PENDIENTE_CIERRE: "Pendiente de cierre",
  FINALIZADO: "Finalizado",
} as const
