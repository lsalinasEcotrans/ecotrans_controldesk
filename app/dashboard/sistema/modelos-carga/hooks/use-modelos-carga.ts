"use client"

import useSWR from "swr"

import { fetchModelos, fetchModelo } from "../services/modelos-carga-api"

// ============================================
// LISTADO DE MODELOS
// ============================================

export function useModelosCarga(params?: {
  q?: string
  tipo?: string
  activo?: boolean
}) {
  const key = params ? ["modelos-carga", params] : "modelos-carga"

  const { data, error, isLoading, mutate } = useSWR(key, () =>
    fetchModelos(params)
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

export function useModeloCarga(id: number) {
  const idValido = Number.isSafeInteger(id) && id > 0

  const { data, error, isLoading, mutate } = useSWR(
    idValido ? ["modelo-carga", id] : null,
    () => fetchModelo(id)
  )

  return {
    modelo: data ?? null,
    isLoading,
    error,
    mutate,
  }
}
