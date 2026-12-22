"use client"
import useSWR from "swr"
import { consultarTurnos, TURNOS_API } from "../services/turnos-api"
import type {
  Bitacora,
  Categoria,
  CatalogoItem,
  Novedad,
} from "../novedades-types"

export const LOCUCION_API = "/api/locucion"
export function useBitacora(turnoId?: number) {
  return useSWR<Bitacora>(
    turnoId ? `${TURNOS_API}/${turnoId}/novedades` : null,
    consultarTurnos,
    { refreshInterval: 15000, revalidateOnFocus: true }
  )
}
export function useCategorias() {
  return useSWR<Categoria[]>(LOCUCION_API + "/categorias", consultarTurnos)
}
export function useCatalogo(
  recurso: "convenios" | "moviles" | "conductores",
  enabled: boolean
) {
  return useSWR<CatalogoItem[]>(
    enabled ? `${LOCUCION_API}/catalogos/${recurso}` : null,
    consultarTurnos,
    { revalidateOnFocus: false, dedupingInterval: 60000 }
  )
}
export function usePendientes(query: string) {
  return useSWR<{ novedades: Novedad[]; total: number; ahora: string }>(
    LOCUCION_API + "/novedades/pendientes?" + query,
    consultarTurnos,
    { refreshInterval: 15000, revalidateOnFocus: true }
  )
}
