import useSWR from "swr"
import { consultarTurnos, TURNOS_API } from "../services/turnos-api"
import type { Operador, TurnoActual } from "../turnos-types"

export function useTurnoActual() {
  return useSWR<TurnoActual>(TURNOS_API + "/actual", consultarTurnos, {
    refreshInterval: 15000,
    revalidateOnFocus: true,
  })
}

export function useOperadores(habilitado: boolean) {
  return useSWR<Operador[]>(
    habilitado ? TURNOS_API + "/operadores" : null,
    consultarTurnos
  )
}
