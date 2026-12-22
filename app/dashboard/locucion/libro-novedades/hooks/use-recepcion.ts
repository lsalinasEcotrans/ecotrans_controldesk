"use client"
import useSWR, { mutate } from "swr"
import { consultarTurnos, TURNOS_API } from "../services/turnos-api"
import type { ControlRecepcion, Recepcion } from "../recepcion-types"

export const recepcionKey = (id: number) => `${TURNOS_API}/${id}/recepcion`
export const controlKey = (id: number) =>
  `${TURNOS_API}/${id}/control-recepcion`

export function useRecepcion(id?: number) {
  return useSWR<Recepcion>(id ? recepcionKey(id) : null, consultarTurnos, {
    refreshInterval: 15000,
    revalidateOnFocus: true,
  })
}
export function useControlRecepcion(id?: number) {
  return useSWR<ControlRecepcion>(id ? controlKey(id) : null, consultarTurnos, {
    refreshInterval: 15000,
    revalidateOnFocus: true,
  })
}

export async function actualizarRecepcion(id: number) {
  await Promise.allSettled([
    mutate(TURNOS_API + "/actual"),
    mutate(recepcionKey(id)),
    mutate(controlKey(id)),
    mutate(`${TURNOS_API}/${id}/novedades`),
  ])
}
