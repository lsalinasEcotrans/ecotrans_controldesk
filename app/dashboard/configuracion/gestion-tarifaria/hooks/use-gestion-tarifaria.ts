import useSWR from "swr"
import { consultarTarifaria } from "../services/tarifaria-api"

export function useGestionTarifaria() {
  return useSWR("gestion-tarifaria", consultarTarifaria)
}
