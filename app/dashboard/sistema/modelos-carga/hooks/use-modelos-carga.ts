"use client"

import useSWR from "swr"
import { fetchModelos } from "../services/modelos-carga-api"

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
