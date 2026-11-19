// app/dashboard/configuracion/pax-importantes/components/pax-table.tsx
"use client"

import { Badge } from "@/components/ui/badge"
import {
  ContextMenu,
  ContextMenuContent,
  ContextMenuItem,
  ContextMenuSeparator,
  ContextMenuTrigger,
} from "@/components/ui/context-menu"
import {
  PencilSimpleIcon,
  PowerIcon,
  TrashIcon,
  UserCircleIcon,
  BuildingsIcon,
  PhoneIcon,
} from "@phosphor-icons/react"
import type { PaxImportante } from "../types"

type Props = {
  pax: PaxImportante[]
  puedeEjecutar: boolean
  onEditar: (pax: PaxImportante) => void
  onToggle: (pax: PaxImportante) => void
  onEliminar: (pax: PaxImportante) => void
}

export function PaxTable({
  pax,
  puedeEjecutar,
  onEditar,
  onToggle,
  onEliminar,
}: Props) {
  return (
    <div className="overflow-x-auto rounded border">
      <table className="w-full text-sm">
        <thead className="bg-muted/50">
          <tr className="text-left">
            <th className="px-4 py-3">Nombre</th>
            <th className="px-4 py-3">Teléfono</th>
            <th className="px-4 py-3">Cargo</th>
            <th className="px-4 py-3">Empresa</th>
            <th className="px-4 py-3">Estado</th>
          </tr>
        </thead>
        <tbody>
          {pax.map((p) => {
            const puedeToggle = puedeEjecutar
            const puedeEliminar = puedeEjecutar

            return (
              <ContextMenu key={p.id}>
                <ContextMenuTrigger
                  render={
                    <tr className="cursor-context-menu border-t hover:bg-muted/40" />
                  }
                >
                  <td className="px-4 py-3 font-medium">
                    <div className="flex items-center gap-2">
                      <UserCircleIcon className="size-4 text-muted-foreground" />
                      {p.nombre}
                    </div>
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-2 text-muted-foreground">
                      <PhoneIcon className="size-3.5" />
                      {p.telefono}
                    </div>
                  </td>
                  <td className="px-4 py-3 text-muted-foreground">
                    {p.cargo || "—"}
                  </td>
                  <td className="px-4 py-3">
                    {p.empresa ? (
                      <div className="flex items-center gap-2 text-muted-foreground">
                        <BuildingsIcon className="size-3.5" />
                        {p.empresa}
                      </div>
                    ) : (
                      <span className="text-muted-foreground">—</span>
                    )}
                  </td>
                  <td className="px-4 py-3">
                    {p.estado === "ACTIVO" ? (
                      <Badge className="bg-green-100 text-green-800 hover:bg-green-100">
                        Activo
                      </Badge>
                    ) : (
                      <Badge variant="secondary">Inactivo</Badge>
                    )}
                  </td>
                </ContextMenuTrigger>

                <ContextMenuContent className="w-48">
                  <ContextMenuItem
                    disabled={!puedeEjecutar}
                    onClick={() => onEditar(p)}
                  >
                    <PencilSimpleIcon className="mr-2 size-4" />
                    Editar
                  </ContextMenuItem>

                  <ContextMenuSeparator />

                  <ContextMenuItem
                    disabled={!puedeToggle}
                    onClick={() => onToggle(p)}
                  >
                    <PowerIcon className="mr-2 size-4" />
                    {p.estado === "ACTIVO" ? "Desactivar" : "Activar"}
                  </ContextMenuItem>

                  <ContextMenuSeparator />

                  <ContextMenuItem
                    disabled={!puedeEliminar}
                    onClick={() => onEliminar(p)}
                    className="text-destructive focus:text-destructive"
                  >
                    <TrashIcon className="mr-2 size-4" />
                    Eliminar
                  </ContextMenuItem>
                </ContextMenuContent>
              </ContextMenu>
            )
          })}
        </tbody>
      </table>
    </div>
  )
}
