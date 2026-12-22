import useSWR from "swr"
import { consultarHistorialCargas } from "../services/servicios-api"

export function useHistorialCargas(antesDe: number) {
  return useSWR(["historial-cargas", antesDe], ([, cursor]) =>
    consultarHistorialCargas(cursor)
  )
}
