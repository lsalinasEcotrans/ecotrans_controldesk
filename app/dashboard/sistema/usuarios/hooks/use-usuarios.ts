// app/dashboard/sistema/usuarios/hooks/use-usuarios.ts
"use client"

import { useCallback, useEffect, useState } from "react"
import { usuariosApi } from "../services/usuarios-api"
import type { Usuario } from "../types"

export function useUsuarios(enabled: boolean) {
  const [usuarios, setUsuarios] = useState<Usuario[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const cargar = useCallback(async () => {
    setLoading(true)
    setError(null)
    try {
      const data = await usuariosApi.listar()
      setUsuarios(data)
    } catch (e: any) {
      setError(e.message || "Error inesperado")
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    if (enabled) cargar()
  }, [enabled, cargar])

  return { usuarios, loading, error, setError, recargar: cargar }
}
