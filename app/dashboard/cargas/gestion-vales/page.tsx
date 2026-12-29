"use client"

import Link from "next/link"
import { UploadSimple } from "@phosphor-icons/react"
import { Badge } from "@/components/ui/badge"
import { ChildrenLoader } from "@/components/children-loader"
import {
  ContextMenu,
  ContextMenuContent,
  ContextMenuItem,
  ContextMenuSeparator,
  ContextMenuTrigger,
} from "@/components/ui/context-menu"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import { useUser } from "@/components/user-provider"
import { useGestionVales } from "./hooks/use-gestion-vales"

export default function Page() {
  const { hasPermiso } = useUser()
  const puedeEjecutar = hasPermiso("cargas.gestion-vales", "EJECUTAR")
  const { data, error, isLoading } = useGestionVales()

  return (
    <div className="space-y-5 p-4 sm:p-6">
      <header>
        <h1 className="text-2xl font-semibold">Gestión de vales</h1>
        <p className="text-sm text-muted-foreground">
          Clientes registrados en Gestión tarifaria.
        </p>
      </header>

      {isLoading ? (
        <ChildrenLoader title="clientes de gestión de vales" />
      ) : error ? (
        <p
          role="alert"
          className="rounded-lg border border-destructive/30 p-4 text-sm text-destructive"
        >
          {error.message}
        </p>
      ) : (
        <div className="rounded-xl border bg-card">
          <Table aria-label="Clientes para gestión de vales">
            <TableHeader className="bg-muted/40">
              <TableRow>
                <TableHead>Cliente</TableHead>
                <TableHead>Código de cuenta</TableHead>
                <TableHead>Estado</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {!data?.length && (
                <TableRow>
                  <TableCell
                    colSpan={3}
                    className="py-8 text-center text-muted-foreground"
                  >
                    Todavía no hay clientes registrados en Gestión tarifaria.
                  </TableCell>
                </TableRow>
              )}
              {data?.map((cliente) => {
                const celdas = (
                  <>
                    <TableCell className="font-medium">
                      {cliente.convenio_nombre}
                    </TableCell>
                    <TableCell className="tabular-nums">
                      {cliente.convenio_account_code}
                    </TableCell>
                    <TableCell>
                      <Badge
                        variant="outline"
                        className={
                          cliente.activo
                            ? "border-emerald-500/30 bg-emerald-500/10 text-emerald-700 dark:text-emerald-400"
                            : "text-muted-foreground"
                        }
                      >
                        {cliente.activo ? "Activo" : "Inactivo"}
                      </Badge>
                    </TableCell>
                  </>
                )

                return (
                  <ContextMenu key={cliente.id}>
                    <ContextMenuTrigger
                      render={<TableRow className="cursor-context-menu" />}
                    >
                      {celdas}
                    </ContextMenuTrigger>
                    <ContextMenuContent className="w-64">
                      <div className="px-2 py-2">
                        <p className="text-[11px] font-medium text-muted-foreground">
                          Cliente seleccionado
                        </p>
                        <p
                          className="mt-1 truncate text-sm font-semibold"
                          title={cliente.convenio_nombre}
                        >
                          {cliente.convenio_nombre}
                        </p>
                        <p className="text-xs text-muted-foreground">
                          Cuenta {cliente.convenio_account_code}
                        </p>
                      </div>
                      <ContextMenuSeparator />
                      <ContextMenuItem
                        nativeButton={false}
                        render={
                          <Link
                            href={`/dashboard/cargas/gestion-vales/${cliente.id}/pendientes`}
                          />
                        }
                      >
                        Historial de cargas
                      </ContextMenuItem>
                      {puedeEjecutar && (
                        <ContextMenuItem
                          disabled={!cliente.activo}
                          nativeButton={false}
                          render={
                            <Link
                              href={`/dashboard/cargas/gestion-vales/${cliente.id}/cargar`}
                            />
                          }
                        >
                          <UploadSimple aria-hidden="true" /> Cargar vales
                        </ContextMenuItem>
                      )}
                    </ContextMenuContent>
                  </ContextMenu>
                )
              })}
            </TableBody>
          </Table>
        </div>
      )}
    </div>
  )
}
