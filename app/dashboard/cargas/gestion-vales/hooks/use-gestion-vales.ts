import useSWR from "swr"
import {
  consultarClientesVales,
  consultarCargaVales,
  type ResumenVales,
} from "../services/gestion-vales-api"

export function useGestionVales() {
  return useSWR("/api/cargas/gestion-vales/clientes", consultarClientesVales)
}

export function useResumenVales(
  clienteId: string,
  cargaId: string,
  fila: number | null
) {
  const ruta = `/api/cargas/gestion-vales/${clienteId}/cargas/${cargaId}`
  const resumen = useSWR<ResumenVales>(ruta, consultarCargaVales)
  const detalle = useSWR<{
    reserva: Record<string, unknown>
    pendientes: string[]
  }>(fila === null ? null : `${ruta}/vales/${fila}`, consultarCargaVales)
  return { resumen, detalle }
}

export function useHistorialVales(clienteId: string) {
  return useSWR<
    {
      id: number
      archivo: string
      cantidad: number
      enviados: number
      created_at: string
    }[]
  >(
    `/api/cargas/gestion-vales/${clienteId}/pendientes?todos=true`,
    consultarCargaVales,
    {
      revalidateOnFocus: true,
      revalidateOnMount: true,
    }
  )
}
