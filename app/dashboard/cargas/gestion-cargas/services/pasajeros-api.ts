import type { PasajeroFormData } from "../[modeloId]/pasajeros/components/pasajeros-form"
import type { ModeloCarga } from "@/app/dashboard/sistema/modelos-carga/types"

// app/dashboard/cargas/gestion-cargas/services/pasajeros-api.ts

import type { DireccionGeorreferenciada } from "@/services/ghost/types"

export type DatosPasajero = Record<
  string,
  string | DireccionGeorreferenciada | null
>

export type CrearPasajeroPayload = {
  datos: DatosPasajero
}

export type CrearPasajeroResponse = {
  id: number
  modelo_carga_id: number
  campo_clave: "rut" | "telefono"
  clave_busqueda: string
  pasajero: string
  mensaje: string
}

export async function crearPasajero(
  modeloId: number,
  payload: CrearPasajeroPayload
): Promise<CrearPasajeroResponse> {
  const response = await fetch(`/api/cargas/modelos/${modeloId}/pasajeros`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify(payload),
    cache: "no-store",
  })

  const data = await response.json()

  if (!response.ok) {
    throw new Error(
      typeof data.detail === "string"
        ? data.detail
        : "No se pudo registrar el pasajero"
    )
  }

  return data
}

export type Pasajero = {
  id: number
  modelo_carga_id: number
  clave_busqueda: string
  datos: DatosPasajero
  activo: boolean
}

export type DetallePasajero = Omit<Pasajero, "datos"> & {
  datos: PasajeroFormData
  modelo: Pick<ModeloCarga, "nombre" | "tipo" | "activo" | "convenio_account_code" | "convenio_nombre">
    & { campos: unknown }
}

export type ListadoPasajeros = {
  modelo_id: number
  modelo_nombre: string
  total: number
  limit: number
  offset: number
  pasajeros: Pasajero[]
}

export function rutaApiPasajeros(modeloId: number) {
  return `/api/cargas/modelos/${modeloId}/pasajeros`
}

export async function consultarPasajeros<T>(url: string, init?: RequestInit): Promise<T> {
  const res = await fetch(url, { ...init, cache: "no-store" })
  const data = await res.json().catch(() => null)
  if (!res.ok || data === null) {
    throw new Error(typeof data?.detail === "string" ? data.detail : "No se pudo completar la operación de pasajeros.")
  }
  return data
}
