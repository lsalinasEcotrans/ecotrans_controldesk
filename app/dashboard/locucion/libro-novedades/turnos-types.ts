import type { ResumenRecepcion } from "./recepcion-types"

export type HorarioTurno = {
  horario_turno_id: number
  horario_version_id: number
  nombre: string
  fecha_operacional: string
  inicio_programado: string
  termino_programado: string
}

export type Operador = { id: number; nombre: string }
export type Participante = {
  id: number
  usuario_id: number
  nombre: string
  incorporado_at: string
  entrada_at: string | null
  activo: boolean | number
  recepcion: ResumenRecepcion
}

export type Turno = HorarioTurno & {
  id: number
  estado: "EN_CURSO" | "PENDIENTE_CIERRE" | "FINALIZADO"
  inicio_real: string
  encargado_id: number
  encargado_nombre: string
  iniciado_por: number
  iniciado_por_nombre: string
  termino_real: string | null
  finalizado_por: number | null
  finalizado_por_nombre: string | null
}

export type TurnoActual = {
  ahora: string
  horario: HorarioTurno
  turno: Turno | null
  participantes: Participante[]
  pendientes_cierre: {
    id: number
    nombre: string
    fecha_operacional: string
    termino_programado: string
  }[]
  puede_cerrar: boolean
  puede_administrar: boolean
  puede_regularizar: boolean
  recepcion: ResumenRecepcion | null
}

export function hora(fecha: string) {
  return new Intl.DateTimeFormat("es-CL", {
    timeZone: "America/Santiago",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  }).format(new Date(fecha))
}

export function dia(fecha: string) {
  return new Intl.DateTimeFormat("es-CL", {
    timeZone: "America/Santiago",
    dateStyle: "long",
  }).format(new Date(fecha.length === 10 ? fecha + "T12:00:00Z" : fecha))
}
