// app/dashboard/sistema/roles/hooks/use-roles.ts
"use client"

import useSWR from "swr"
import { rolesApi } from "../services/roles-api"

export function useRoles(enabled: boolean) {
  const { data, error, isLoading, mutate } = useSWR(
    enabled ? "roles" : null,
    () => rolesApi.listar(),
    {
      revalidateOnMount: true,
      keepPreviousData: true,
    }
  )

  return {
    roles: data?.roles ?? [],
    recursosDisponibles: data?.recursos_disponibles ?? [],
    loading: isLoading,
    error: (error as Error | undefined)?.message ?? null,
    setError: (_value: string | null) => {},
    recargar: mutate,
  }
}
