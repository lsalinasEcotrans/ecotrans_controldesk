"use client"

import useSWR, { useSWRConfig } from "swr"
import useSWRMutation from "swr/mutation"

import {
  consultarPasajeros,
  crearPasajero,
  rutaApiPasajeros,
  type ListadoPasajeros,
  type DetallePasajero,
  type CrearPasajeroPayload,
  type CrearPasajeroResponse,
} from "../services/pasajeros-api"

export function useCrearPasajero(modeloId: number) {
  const modeloValido = Number.isSafeInteger(modeloId) && modeloId > 0

  const { trigger, isMutating, error } = useSWRMutation<
    CrearPasajeroResponse,
    Error,
    string | null,
    CrearPasajeroPayload
  >(
    modeloValido ? `/api/cargas/modelos/${modeloId}/pasajeros` : null,
    (_, { arg }) => crearPasajero(modeloId, arg)
  )

  return {
    crear: trigger,
    guardando: isMutating,
    error,
  }
}

export function usePasajeros(modeloId: number, activo: boolean, q: string, offset: number, habilitado: boolean) {
  const query = new URLSearchParams({ activo: String(activo), q, limit: "10", offset: String(offset) })
  const key = habilitado ? `${rutaApiPasajeros(modeloId)}?${query}` : null
  return useSWR<ListadoPasajeros, Error>(key, consultarPasajeros<ListadoPasajeros>)
}

export function usePasajero(modeloId: number, pasajeroId: number, habilitado: boolean) {
  const key = habilitado ? `${rutaApiPasajeros(modeloId)}/${pasajeroId}` : null
  return useSWR<DetallePasajero, Error>(key, consultarPasajeros<DetallePasajero>)
}

export function useActualizarPasajeros(modeloId: number) {
  const { mutate } = useSWRConfig()
  const ruta = rutaApiPasajeros(modeloId)

  return (pasajeroId?: number) =>
    mutate(
      (key) => typeof key === "string" && (
        key.startsWith(`${ruta}?`) || key === `${ruta}/${pasajeroId}`
      ),
      undefined,
      { revalidate: true }
    )
}
