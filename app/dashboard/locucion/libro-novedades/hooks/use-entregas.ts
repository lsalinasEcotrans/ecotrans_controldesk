"use client"
import useSWR, { mutate } from "swr"
import { consultarTurnos, TURNOS_API } from "../services/turnos-api"
import type {
  DetalleTurno,
  HistorialTurnos,
  PreviaCierre,
} from "../entrega-types"
import { actualizarRecepcion } from "./use-recepcion"

export function useHistorial(query: string) {
  return useSWR<HistorialTurnos>(
    TURNOS_API + (query ? "?" + query : ""),
    consultarTurnos,
    { refreshInterval: 15000, revalidateOnFocus: true }
  )
}
export function useDetalleTurno(id?: number) {
  return useSWR<DetalleTurno>(
    id ? `${TURNOS_API}/${id}` : null,
    consultarTurnos,
    { refreshInterval: 15000, revalidateOnFocus: true }
  )
}
export function usePreviaCierre(id: number) {
  // Se conserva el resumen presentado hasta que el usuario solicite actualizarlo.
  // El backend comprueba su revisión bajo bloqueo antes de cerrar.
  return useSWR<PreviaCierre>(
    `${TURNOS_API}/${id}/resumen-cierre`,
    consultarTurnos,
    { revalidateOnFocus: false, revalidateOnReconnect: false }
  )
}
export async function actualizarCierre(id: number, receptorId?: number | null) {
  await Promise.allSettled([
    actualizarRecepcion(id),
    ...(receptorId ? [actualizarRecepcion(receptorId)] : []),
    mutate(`${TURNOS_API}/${id}`),
    mutate(
      (key) =>
        typeof key === "string" &&
        (key === TURNOS_API || key.startsWith(TURNOS_API + "?"))
    ),
  ])
}
