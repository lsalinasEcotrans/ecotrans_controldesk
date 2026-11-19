"use client"

import { CircleNotchIcon } from "@phosphor-icons/react"
import { usePathname } from "next/navigation"
import { useMemo } from "react"
import { appMenu, type AppMenuItem } from "@/config/app-menu"

function findBreadcrumbs(
  items: AppMenuItem[],
  pathname: string,
  parents: AppMenuItem[] = []
): AppMenuItem[] {
  for (const item of items) {
    if (item.url === pathname) {
      return [...parents, item]
    }

    if (item.items?.length) {
      const result = findBreadcrumbs(item.items, pathname, [...parents, item])

      if (result.length > 0) {
        return result
      }
    }
  }

  return []
}

interface ChildrenLoaderProps {
  title?: string
  description?: string
}

export function ChildrenLoader({ title, description }: ChildrenLoaderProps) {
  const pathname = usePathname()

  const pageTitle = useMemo(() => {
    if (title) return title

    const breadcrumbs = findBreadcrumbs(appMenu, pathname)
    const currentItem = breadcrumbs.at(-1)

    if (currentItem?.title) return currentItem.title

    // Respaldo para rutas que no están en appMenu.
    const segment = pathname.split("/").filter(Boolean).at(-1)

    if (!segment) return "Contenido"

    return segment
      .replace(/[-_]/g, " ")
      .replace(/\b\w/g, (letter) => letter.toUpperCase())
  }, [pathname, title])

  const loadingDescription =
    description ?? "Estamos preparando la información..."

  return (
    <div
      role="status"
      aria-live="polite"
      className="flex min-h-62.5 flex-col items-center justify-center gap-6 rounded-lg border bg-background p-8"
    >
      <div className="flex h-12 w-12 items-center justify-center rounded-full bg-muted">
        <CircleNotchIcon
          aria-hidden="true"
          className="h-5 w-5 animate-spin text-muted-foreground"
        />
      </div>

      <div className="space-y-2 text-center">
        <p className="text-sm font-medium text-foreground">
          Cargando {pageTitle}...
        </p>

        <p className="text-xs text-muted-foreground">{loadingDescription}</p>
      </div>
    </div>
  )
}
