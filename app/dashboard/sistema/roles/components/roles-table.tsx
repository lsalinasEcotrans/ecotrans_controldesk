// app/dashboard/sistema/roles/components/roles-table.tsx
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
  LockIcon,
  PencilSimpleIcon,
  PowerIcon,
  ShieldCheckIcon,
  TrashIcon,
} from "@phosphor-icons/react"
import type { Rol } from "../types"

type Props = {
  roles: Rol[]
  puedeEjecutar: boolean
  onEditar: (rol: Rol) => void
  onPermisos: (rol: Rol) => void
  onToggle: (rol: Rol) => void
  onEliminar: (rol: Rol) => void
}

export function RolesTable({
  roles,
  puedeEjecutar,
  onEditar,
  onPermisos,
  onToggle,
  onEliminar,
}: Props) {
  return (
    <div className="overflow-x-auto rounded border">
      <table className="w-full text-sm">
        <thead className="bg-muted/50">
          <tr className="text-left">
            <th className="px-4 py-3">Clave</th>
            <th className="px-4 py-3">Nombre</th>
            <th className="px-4 py-3">Descripción</th>
            <th className="px-4 py-3">Usuarios</th>
            <th className="px-4 py-3">Estado</th>
          </tr>
        </thead>
        <tbody>
          {roles.map((rol) => {
            const puedeEditar = puedeEjecutar
            const puedePermisos = puedeEjecutar && !rol.es_sistema
            const puedeToggle =
              puedeEjecutar && !rol.es_sistema && rol.usuarios_asignados === 0
            const puedeEliminar =
              puedeEjecutar && !rol.es_sistema && rol.usuarios_asignados === 0

            return (
              <ContextMenu key={rol.id}>
                <ContextMenuTrigger
                  render={
                    <tr className="cursor-context-menu border-t hover:bg-muted/40" />
                  }
                >
                  <td className="px-4 py-3 font-mono text-xs">{rol.clave}</td>
                  <td className="px-4 py-3">{rol.nombre}</td>
                  <td className="px-4 py-3 text-muted-foreground">
                    {rol.descripcion || "—"}
                  </td>
                  <td className="px-4 py-3">
                    {rol.usuarios_asignados === 0 ? (
                      <span className="text-muted-foreground">0</span>
                    ) : (
                      <Badge variant="secondary">
                        {rol.usuarios_asignados}
                      </Badge>
                    )}
                  </td>
                  <td className="px-4 py-3">
                    {rol.es_sistema ? (
                      <Badge variant="outline" className="gap-1">
                        <LockIcon className="size-3" /> Sistema
                      </Badge>
                    ) : rol.activo ? (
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
                    disabled={!puedeEditar}
                    onClick={() => onEditar(rol)}
                  >
                    <PencilSimpleIcon className="mr-2 size-4" />
                    Editar
                  </ContextMenuItem>

                  <ContextMenuItem
                    disabled={!puedePermisos}
                    onClick={() => onPermisos(rol)}
                  >
                    <ShieldCheckIcon className="mr-2 size-4" />
                    Permisos
                  </ContextMenuItem>

                  {!rol.es_sistema && (
                    <>
                      <ContextMenuSeparator />

                      <ContextMenuItem
                        disabled={!puedeToggle}
                        onClick={() => onToggle(rol)}
                      >
                        <PowerIcon className="mr-2 size-4" />
                        {rol.activo ? "Desactivar" : "Activar"}
                      </ContextMenuItem>

                      <ContextMenuSeparator />

                      <ContextMenuItem
                        disabled={!puedeEliminar}
                        onClick={() => onEliminar(rol)}
                        className="text-destructive focus:text-destructive"
                      >
                        <TrashIcon className="mr-2 size-4" />
                        Eliminar
                      </ContextMenuItem>
                    </>
                  )}
                </ContextMenuContent>
              </ContextMenu>
            )
          })}
        </tbody>
      </table>
    </div>
  )
}
