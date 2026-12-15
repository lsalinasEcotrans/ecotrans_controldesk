// components/user-provider.tsx
"use client"

import * as React from "react"
import { cerrarSesion } from "@/lib/cerrar-sesion"

export type User = {
  id: number
  username: string
  full_name: string
  correo: string | null
  departamento: string | null
  api_externa: boolean
  es_superusuario: boolean
  permisos: Record<string, string[]>
}

type UserContextType = {
  user: User | null
  loading: boolean
  refreshUser: () => Promise<void>
  hasPermiso: (recurso: string, accion?: string) => boolean
}

const UserContext = React.createContext<UserContextType | undefined>(undefined)

export function UserProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = React.useState<User | null>(null)
  const [loading, setLoading] = React.useState(true)

  const refreshUser = React.useCallback(async () => {
    try {
      setLoading(true)

      const response = await fetch("/api/auth/me", {
        method: "GET",
        cache: "no-store",
      })

      if (response.status === 401) {
        setUser(null)
        await cerrarSesion()
        if (
          typeof window !== "undefined" &&
          !window.location.pathname.startsWith("/login")
        ) {
          window.location.replace("/login")
        }
        return
      }

      if (!response.ok) {
        setUser(null)
        return
      }

      const data = await response.json()

      if (data.user && data.permisos) {
        const nextUser: User = {
          ...data.user,
          es_superusuario: data.es_superusuario ?? false,
          permisos: data.permisos,
        }

        // 🔑 No actualizar si es idéntico → evita re-render del sidebar
        setUser((prev) => {
          if (
            prev &&
            prev.id === nextUser.id &&
            prev.username === nextUser.username &&
            prev.full_name === nextUser.full_name &&
            prev.correo === nextUser.correo &&
            prev.departamento === nextUser.departamento &&
            prev.api_externa === nextUser.api_externa &&
            prev.es_superusuario === nextUser.es_superusuario &&
            JSON.stringify(prev.permisos) === JSON.stringify(nextUser.permisos)
          ) {
            return prev
          }
          return nextUser
        })
      } else {
        setUser(null)
      }
    } catch (error) {
      console.error("Error obteniendo usuario:", error)
      setUser(null)
    } finally {
      setLoading(false)
    }
  }, [])

  React.useEffect(() => {
    refreshUser()
  }, [refreshUser])

  const hasPermiso = React.useCallback(
    (recurso: string, accion: string = "VER") => {
      if (!user?.permisos) return false
      return user.permisos[recurso]?.includes(accion) ?? false
    },
    [user]
  )

  return (
    <UserContext.Provider value={{ user, loading, refreshUser, hasPermiso }}>
      {children}
    </UserContext.Provider>
  )
}

export function useUser() {
  const context = React.useContext(UserContext)
  if (!context) {
    throw new Error("useUser debe utilizarse dentro de UserProvider")
  }
  return context
}
