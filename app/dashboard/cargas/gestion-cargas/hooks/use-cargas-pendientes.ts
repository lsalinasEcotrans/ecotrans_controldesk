import useSWR from "swr"

import { listarCargasPendientes } from "../services/servicios-api"

export function useCargasPendientes(modeloId: string | null) {
  return useSWR(modeloId ? ["cargas-pendientes", modeloId] : null, ([, id]) =>
    listarCargasPendientes(id)
  )
}
