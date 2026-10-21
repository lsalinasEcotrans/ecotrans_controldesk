// app/dashboard/layout.tsx
import { TooltipProvider } from "@/components/ui/tooltip"
import { UserProvider } from "@/components/user-provider"
import { AppSidebar } from "@/components/app-sidebar"
import { TopLoader } from "@/components/top-loader"

import {
  SidebarInset,
  SidebarProvider,
  SidebarTrigger,
} from "@/components/ui/sidebar"

import { Separator } from "@/components/ui/separator"
import { AppBreadcrumb } from "@/components/app-breadcrumb"

export default function DashboardLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <UserProvider>
      <TopLoader />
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

            {children}
          </SidebarInset>
        </SidebarProvider>
      </TooltipProvider>
    </UserProvider>
  )
}
