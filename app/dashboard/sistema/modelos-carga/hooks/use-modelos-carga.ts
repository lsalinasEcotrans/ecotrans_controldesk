"use client"

import useSWR from "swr"

import { fetchModelos, fetchModelo } from "../services/modelos-carga-api"

// ============================================
// LISTADO DE MODELOS
// ============================================

export function useModelosCarga(
  params?: {
    q?: string
    tipo?: string
    activo?: boolean
  },
  ambito: "sistema" | "cargas" = "sistema"
) {
  const recurso =
    ambito === "sistema" ? "modelos-carga" : "modelos-carga-operativos"
  const key = params ? [recurso, params] : recurso

  const { data, error, isLoading, mutate } = useSWR(key, () =>
    fetchModelos(params, ambito)
  )

  return {
    modelos: data?.modelos ?? [],
    isLoading,
    error,
    mutate,
  }
}

// ============================================
// CONSULTA INDIVIDUAL
// ============================================

export function useModeloCarga(
  id: number,
  ambito: "sistema" | "cargas" = "sistema"
) {
  const idValido = Number.isSafeInteger(id) && id > 0

  const { data, error, isLoading, mutate } = useSWR(
    idValido
      ? [ambito === "sistema" ? "modelo-carga" : "modelo-carga-operativo", id]
      : null,
    () => fetchModelo(id, ambito)
  )

  return {
    modelo: data ?? null,
    isLoading,
    error,
    mutate,
  }
}
