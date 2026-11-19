"use client"

import Link from "next/link"
import * as React from "react"
import Image from "next/image"

import { useUser } from "@/components/user-provider"
import { appMenu, filtrarMenu, type AppMenuItem } from "@/config/app-menu"

import { NavMain } from "@/components/nav-main"
import { NavSecondary } from "@/components/nav-secondary"
import { NavUser } from "@/components/nav-user"

import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
} from "@/components/ui/sidebar"

import {
  // ─── Íconos de app-menu.ts mapeados a Phosphor ───
  HandshakeIcon,
  CoinsIcon,
  FileTextIcon,
  DatabaseIcon,
  HeadsetIcon,
  CalendarIcon,
  ChartPieIcon,
  WrenchIcon,
  GearIcon,
  FlaskIcon,
  FilesIcon,
  CpuIcon,
  MonitorIcon,

  // ─── Íconos estáticos que ya tenías ──────────────
  LifebuoyIcon,
  AddressBookIcon,
} from "@phosphor-icons/react"

// ============================================================
// MAPA: string del app-menu → componente Phosphor
// ============================================================

const ICONS: Record<string, React.ReactNode> = {
  // App-menu keys
  Handshake: <HandshakeIcon />,
  HandCoins: <CoinsIcon />,
  FileCheck: <FileTextIcon />,
  Database: <DatabaseIcon />,
  Headset: <HeadsetIcon />,
  CalendarSync: <CalendarIcon />,
  FileChartPie: <ChartPieIcon />,
  Wrench: <WrenchIcon />,
  MonitorCog: <GearIcon />,
  FlaskConical: <FlaskIcon />,
  Files: <FilesIcon />,
  CPU: <CpuIcon />,
  Monitor: <MonitorIcon />,
}

// ============================================================
// Transformar AppMenuItem[] al shape que espera <NavMain />
// ============================================================

function toNavItems(
  items: AppMenuItem[]
): Parameters<typeof NavMain>[0]["items"] {
  return items.map((item) => ({
    title: item.title,
    url: item.url,
    icon: item.icon ? ICONS[item.icon] : undefined,
    external: item.external, // ← nuevo (para items hoja)
    items: item.items
      ? item.items.map((sub) => ({
          title: sub.title,
          url: sub.url,
          external: sub.external, // ← nuevo (para sub-items)
        }))
      : undefined,
  }))
}

// ============================================================
// Datos estáticos (secundarios, no van al backend)
// ============================================================

const staticData = {
  navSecondary: [
    {
      title: "Directorio",
      url: "/dashboard/herramientas/directorio",
      icon: <AddressBookIcon />,
    },
    {
      title: "Soporte",
      url: "/dashboard/herramientas/soporte",
      icon: <LifebuoyIcon />,
    },
  ],
}

// ============================================================
// AppSidebar
// ============================================================

export function AppSidebar({ ...props }: React.ComponentProps<typeof Sidebar>) {
  const { user, loading } = useUser()

  // Filtramos el menú según permisos
  const navItems = React.useMemo(() => {
    if (!user?.permisos) return []
    const visibles = filtrarMenu(appMenu, user.permisos)
    return toNavItems(visibles)
  }, [user?.permisos])

  const userData = {
    name: user?.full_name ?? "",
    email: user?.correo ?? "",
    avatar: "/avatars/shadcn.jpg",
  }

  return (
    <Sidebar variant="inset" {...props}>
      <SidebarHeader>
        <SidebarMenu>
          <SidebarMenuItem>
            <SidebarMenuButton size="lg" render={<Link href="/dashboard" />}>
              <div className="flex size-8 items-center justify-center">
                <Image
                  src="/icon.png"
                  alt=""
                  width={512}
                  height={512}
                  priority
                  className="size-full object-contain"
                />
              </div>

              <div className="font-ecotrans grid flex-1 text-left text-lg leading-tight">
                <span className="truncate font-medium">
                  <span className="text-verde">Eco</span>
                  <span className="text-negro dark:text-white">trans</span>
                </span>
              </div>
            </SidebarMenuButton>
          </SidebarMenuItem>
        </SidebarMenu>
      </SidebarHeader>

      <SidebarContent>
        {!loading && <NavMain items={navItems} />}

        <NavSecondary items={staticData.navSecondary} className="mt-auto" />
      </SidebarContent>

      <SidebarFooter>
        <NavUser user={userData} />
      </SidebarFooter>
    </Sidebar>
  )
}
