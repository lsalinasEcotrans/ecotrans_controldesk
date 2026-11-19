// app/dashboard/sistema/usuarios/hooks/use-usuarios.ts
"use client"

import useSWR from "swr"
import { usuariosApi } from "../services/usuarios-api"

export function useUsuarios(enabled: boolean) {
  const { data, error, isLoading, mutate } = useSWR(
    enabled ? "usuarios" : null,
    () => usuariosApi.listar(),
    {
      revalidateOnMount: true,
      keepPreviousData: true,
    }
  )

  return {
    usuarios: data ?? [],
    loading: isLoading,
    error: (error as Error | undefined)?.message ?? null,
    setError: (_value: string | null) => {},
    recargar: mutate,
  }
}
