// app/dashboard/layout.tsx
"use client"

import { FullPageLoader } from "@/components/full-page-loader"
import { TooltipProvider } from "@/components/ui/tooltip"
import { UserProvider, useUser } from "@/components/user-provider"
import { AppSidebar } from "@/components/app-sidebar"
import { TopLoader } from "@/components/top-loader"
import { RouteGuard } from "@/components/route-guard"
import { SWRProvider } from "@/components/swr-provider"
import { Toaster } from "@/components/ui/toast"

import {
  SidebarInset,
  SidebarProvider,
  SidebarTrigger,
} from "@/components/ui/sidebar"

import { Separator } from "@/components/ui/separator"
import { AppBreadcrumb } from "@/components/app-breadcrumb"

function DashboardShell({ children }: { children: React.ReactNode }) {
  const { user, loading } = useUser()
  const showFullLoader = loading && !user

  return (
    <>
      <FullPageLoader show={showFullLoader} />

      <TooltipProvider>
        <SidebarProvider>
          <AppSidebar />

          <SidebarInset>
            <header className="flex h-16 shrink-0 items-center gap-2">
              <div className="flex items-center gap-2 px-4">
                <SidebarTrigger className="-ml-1" />

                <Separator
                  orientation="vertical"
                  className="mr-2 data-[orientation=vertical]:h-4 data-[orientation=vertical]:self-auto"
                />

                <AppBreadcrumb />
              </div>
            </header>

            <RouteGuard>{children}</RouteGuard>
            <Toaster />
          </SidebarInset>
        </SidebarProvider>
      </TooltipProvider>
    </>
  )
}

export default function DashboardLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <UserProvider>
      <SWRProvider>
        <TopLoader />
        <DashboardShell>{children}</DashboardShell>
      </SWRProvider>
    </UserProvider>
  )
}
