// components/route-guard.tsx
"use client"

import { useEffect } from "react"
import { usePathname, useRouter } from "next/navigation"
import { useUser } from "@/components/user-provider"
import { appMenu, type AppMenuItem } from "@/config/app-menu"

const SIN_ACCESO_PATH = "/dashboard/sin-acceso"

/**
 * Busca el recurso de appMenu que corresponde a una URL.
 * - Coincidencia exacta: /dashboard/sistema/modelos-carga
 * - Coincidencia por prefijo: /dashboard/sistema/modelos-carga/5/editar
 *   → devuelve el ítem /dashboard/sistema/modelos-carga
 * Retorna null si la ruta no está registrada (home, perfil, directorio, etc).
 */
function findRecursoPorRuta(
  items: AppMenuItem[],
  pathname: string
): AppMenuItem | null {
  for (const item of items) {
    // Coincidencia exacta
    if (item.url === pathname && item.url !== "#" && !item.external) {
      return item
    }

    // Coincidencia por prefijo (subrutas dinámicas: /[id], /[id]/editar, /[id]/pasajeros)
    if (
      item.url !== "#" &&
      !item.external &&
      item.url !== "" &&
      pathname.startsWith(item.url + "/")
    ) {
      return item
    }

    // Recurrir a hijos
    if (item.items) {
      const found = findRecursoPorRuta(item.items, pathname)
      if (found) return found
    }
  }
  return null
}

type Props = {
  children: React.ReactNode
}

export function RouteGuard({ children }: Props) {
  const pathname = usePathname()
  const router = useRouter()
  const { user, hasPermiso } = useUser()

  const recurso = findRecursoPorRuta(appMenu, pathname)

  const autorizado =
    !user || // sin user → UserProvider maneja
    !pathname.startsWith("/dashboard") || // fuera del dashboard
    pathname === SIN_ACCESO_PATH || // ya está en sin-acceso
    !recurso || // ruta libre (home, perfil, directorio, etc.)
    (recurso.enabled !== false && hasPermiso(recurso.key, "VER"))

  useEffect(() => {
    if (!autorizado && recurso) {
      const url = `${SIN_ACCESO_PATH}?from=${encodeURIComponent(pathname)}`
      router.replace(url)
    }
  }, [autorizado, recurso, pathname, router])

  // Si no está autorizado, no renderizamos children
  // (evita flash de contenido antes del redirect)
  if (!autorizado) return null

  return <>{children}</>
}
