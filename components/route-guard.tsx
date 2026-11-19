// components/route-guard.tsx
"use client"

import { useEffect } from "react"
import { usePathname, useRouter } from "next/navigation"
import { useUser } from "@/components/user-provider"
import { appMenu, type AppMenuItem } from "@/config/app-menu"

const SIN_ACCESO_PATH = "/dashboard/sin-acceso"

/**
 * Busca el recurso de appMenu que corresponde a una URL.
 * Retorna null si la ruta no está registrada (home, perfil, directorio, etc).
 */
function findRecursoPorRuta(
  items: AppMenuItem[],
  pathname: string
): AppMenuItem | null {
  for (const item of items) {
    if (item.url === pathname && item.url !== "#" && !item.external) {
      return item
    }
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
    !user || // sin user → que UserProvider maneje
    !pathname.startsWith("/dashboard") || // fuera del dashboard
    pathname === SIN_ACCESO_PATH || // ya está en sin-acceso
    !recurso || // ruta libre (home, perfil, etc)
    (recurso.enabled !== false && hasPermiso(recurso.key, "VER"))

  useEffect(() => {
    if (!autorizado && recurso) {
      const url = `${SIN_ACCESO_PATH}?from=${encodeURIComponent(pathname)}`
      router.replace(url)
    }
  }, [autorizado, recurso, pathname, router])

  // Si no está autorizado, no renderizamos el children
  // (evita flash de contenido antes del redirect)
  if (!autorizado) return null

  return <>{children}</>
}
