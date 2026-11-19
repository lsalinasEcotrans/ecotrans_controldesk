"use client"

import useSWR from "swr"

export type Tramo = {
  dia: string
  desde: string
  hasta: string
  entrada: number
  salida: number
  total: number
}

export type DiaCompleto = {
  dia: string
  entrada: number
  salida: number
  total: number
}

export type MetricasCorreos = {
  buzon: string
  rango: {
    desde: string
    hasta: string
    hora_desde: string | null
    hora_hasta: string | null
  }
  tramos: Tramo[]
  total_rango: { entrada: number; salida: number; total: number }
  dias_completos: DiaCompleto[]
  porcentajes: { dia: string; entrada_pct: number; salida_pct: number }[]
  por_hora: { dia: string; hora: string; entrada: number; salida: number }[]
  promedio_por_hora: { entrada: number; salida: number }
  pico: {
    entrada: {
      dia: string
      hora: string
      entrada: number
      salida: number
    } | null
    salida: {
      dia: string
      hora: string
      entrada: number
      salida: number
    } | null
  }
}

async function fetcher(url: string) {
  const res = await fetch(url, { cache: "no-store" })
  if (!res.ok) {
    const err = await res.json().catch(() => ({}))
    throw new Error(err.detail || "Error al cargar métricas")
  }
  return res.json()
}

export function useMetricas(
  params: {
    buzon: string
    fecha_desde: string
    fecha_hasta: string
    hora_desde?: string
    hora_hasta?: string
  } | null
) {
  const key = params
    ? `/api/reportes/correos/metricas?${new URLSearchParams({
        buzon: params.buzon,
        fecha_desde: params.fecha_desde,
        fecha_hasta: params.fecha_hasta,
        ...(params.hora_desde ? { hora_desde: params.hora_desde } : {}),
        ...(params.hora_hasta ? { hora_hasta: params.hora_hasta } : {}),
      }).toString()}`
    : null

  const { data, error, isLoading, mutate } = useSWR<MetricasCorreos>(
    key,
    fetcher
  )
  return { metricas: data, error, isLoading, mutate }
}
