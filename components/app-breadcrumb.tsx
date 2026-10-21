"use client"

import { usePathname } from "next/navigation"

import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from "@/components/ui/breadcrumb"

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

    if (item.items) {
      const result = findBreadcrumbs(item.items, pathname, [...parents, item])

      if (result.length > 0) {
        return result
      }
    }
  }

  return []
}

export function AppBreadcrumb() {
  const pathname = usePathname()

  const breadcrumbs = findBreadcrumbs(appMenu, pathname)

  return (
    <Breadcrumb>
      <BreadcrumbList>
        <BreadcrumbItem>
          {pathname === "/dashboard" ? (
            <BreadcrumbPage>Dashboard</BreadcrumbPage>
          ) : (
            <BreadcrumbLink href="/dashboard">Dashboard</BreadcrumbLink>
          )}
        </BreadcrumbItem>

        {breadcrumbs.map((item, index) => {
          const isLast = index === breadcrumbs.length - 1

          return (
            <span key={item.key} className="flex items-center gap-2">
              <BreadcrumbSeparator />

              <BreadcrumbItem>
                {isLast || item.url === "#" ? (
                  <BreadcrumbPage>{item.title}</BreadcrumbPage>
                ) : (
                  <BreadcrumbLink href={item.url}>{item.title}</BreadcrumbLink>
                )}
              </BreadcrumbItem>
            </span>
          )
        })}
      </BreadcrumbList>
    </Breadcrumb>
  )
}
