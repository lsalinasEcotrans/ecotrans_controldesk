import useSWR from "swr"
import { consultarClientesVales } from "../services/gestion-vales-api"

export function useGestionVales() {
  return useSWR("/api/cargas/gestion-vales/clientes", consultarClientesVales)
}
