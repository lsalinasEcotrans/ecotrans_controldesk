"use client"

import useSWR from "swr"
import { paxApi } from "../services/pax-api"

export function usePax(enabled: boolean, page: number = 1, q: string = "") {
  const { data, error, isLoading, mutate } = useSWR(
    enabled ? ["pax-importantes", page, q] : null,
    () => paxApi.listar(page, q),
    {
      revalidateOnMount: true,
      keepPreviousData: true, // 🔑 Mantiene los datos viejos mientras carga la nueva página
    }
  )

  return {
    pax: data?.pax ?? [],
    total: data?.total ?? 0,
    loading: isLoading,
    error: (error as Error | undefined)?.message ?? null,
    setError: (_p0: any) => {},
    recargar: mutate,
  }
}
