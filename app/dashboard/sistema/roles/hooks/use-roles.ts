// app/dashboard/sistema/roles/hooks/use-roles.ts
"use client"

import { useCallback, useEffect, useState } from "react"
import { rolesApi } from "../services/roles-api"
import type { Rol } from "../types"

export function useRoles(enabled: boolean) {
  const [roles, setRoles] = useState<Rol[]>([])
  const [recursosDisponibles, setRecursosDisponibles] = useState<string[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const cargar = useCallback(async () => {
    setLoading(true)
    setError(null)
    try {
      const data = await rolesApi.listar()
      setRoles(data.roles || [])
      setRecursosDisponibles(data.recursos_disponibles || [])
    } catch (e: any) {
      setError(e.message || "Error inesperado")
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    if (enabled) cargar()
  }, [enabled, cargar])

  return {
    roles,
    recursosDisponibles,
    loading,
    error,
    setError,
    recargar: cargar,
  }
}
