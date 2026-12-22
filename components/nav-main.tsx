// components/nav-main.tsx
"use client"

import Link from "next/link"
import { usePathname } from "next/navigation"
import { useEffect, useState } from "react"

import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from "@/components/ui/collapsible"

import {
  SidebarGroup,
  SidebarGroupLabel,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarMenuSub,
  SidebarMenuSubButton,
  SidebarMenuSubItem,
} from "@/components/ui/sidebar"

import { CaretRightIcon } from "@phosphor-icons/react"

export function NavMain({
  items,
}: {
  items: {
    title: string
    url: string
    icon: React.ReactNode
    isActive?: boolean
    external?: boolean
    items?: {
      title: string
      url: string
      external?: boolean
    }[]
  }[]
}) {
  const pathname = usePathname()

  const isActive = (url: string) =>
    pathname === url || pathname.startsWith(url + "/")

  // ─── Estado controlado de cada grupo (abierto / cerrado) ──
  const [openMap, setOpenMap] = useState<Record<string, boolean>>({})

  // Al cambiar de ruta, abrir los grupos que tengan un hijo activo
  useEffect(() => {
    setOpenMap((prev) => {
      const next = { ...prev }
      let changed = false

      for (const item of items) {
        if (!item.items?.length) continue

        const hasActiveChild = item.items.some((sub) => isActive(sub.url))
        if (hasActiveChild && !next[item.title]) {
          next[item.title] = true
          changed = true
        }
      }

      return changed ? next : prev
    })
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pathname, items])

  const handleOpenChange = (title: string, open: boolean) => {
    setOpenMap((prev) => ({ ...prev, [title]: open }))
  }

  return (
    <SidebarGroup>
      <SidebarGroupLabel>Accesos Intranet</SidebarGroupLabel>

      <SidebarMenu>
        {items.map((item) => {
          const hasActiveChild = item.items?.some((subItem) =>
            isActive(subItem.url)
          )

          // Valor inicial: si no hay nada en openMap todavía,
          // usamos hasActiveChild como fallback
          const isOpen = openMap[item.title] ?? !!hasActiveChild

          return (
            <Collapsible
              key={item.title}
              open={isOpen}
              onOpenChange={(open) => handleOpenChange(item.title, open)}
              className="group/collapsible"
              render={<SidebarMenuItem />}
            >
              {item.items?.length ? (
                <>
                  <CollapsibleTrigger
                    render={
                      <SidebarMenuButton
                        tooltip={item.title}
                        isActive={hasActiveChild}
                        data-sidebar-parent=""
                        aria-label={item.title}
                        className="group"
                      />
                    }
                  >
                    {item.icon}

                    <span className="flex min-w-0 items-center gap-1 group-data-[collapsible=icon]:hidden">
                      <span
                        aria-hidden="true"
                        className={`shrink-0 font-semibold text-sidebar-active-indicator ${hasActiveChild ? "" : "invisible"}`}
                      >
                        [
                      </span>
                      <span
                        className={`truncate ${hasActiveChild ? "font-medium" : ""}`}
                      >
                        {item.title}
                      </span>
                      <span
                        aria-hidden="true"
                        className={`shrink-0 font-semibold text-sidebar-active-indicator ${hasActiveChild ? "" : "invisible"}`}
                      >
                        ]
                      </span>
                    </span>

                    <CaretRightIcon className="ml-auto transition-transform duration-200 group-data-[collapsible=icon]:hidden group-data-panel-open:rotate-90" />
                  </CollapsibleTrigger>

                  <CollapsibleContent>
                    <SidebarMenuSub>
                      {item.items.map((subItem) => (
                        <SidebarMenuSubItem key={subItem.title}>
                          <SidebarMenuSubButton
                            isActive={isActive(subItem.url)}
                            render={
                              subItem.external ? (
                                <a
                                  href={subItem.url}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                />
                              ) : (
                                <Link href={subItem.url} />
                              )
                            }
                          >
                            <span>{subItem.title}</span>
                          </SidebarMenuSubButton>
                        </SidebarMenuSubItem>
                      ))}
                    </SidebarMenuSub>
                  </CollapsibleContent>
                </>
              ) : (
                <SidebarMenuButton
                  tooltip={item.title}
                  isActive={isActive(item.url)}
                  render={
                    item.external ? (
                      <a
                        href={item.url}
                        target="_blank"
                        rel="noopener noreferrer"
                      />
                    ) : (
                      <Link href={item.url} />
                    )
                  }
                >
                  {item.icon}

                  <span>{item.title}</span>
                </SidebarMenuButton>
              )}
            </Collapsible>
          )
        })}
      </SidebarMenu>
    </SidebarGroup>
  )
}
