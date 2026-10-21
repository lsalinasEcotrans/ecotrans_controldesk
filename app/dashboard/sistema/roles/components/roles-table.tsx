// app/dashboard/sistema/roles/components/roles-table.tsx
"use client"

import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import {
  LockIcon,
  PencilSimpleIcon,
  PowerIcon,
  TrashIcon,
} from "@phosphor-icons/react"
import type { Rol } from "../types"

type Props = {
  roles: Rol[]
  puedeEjecutar: boolean
  onEditar: (rol: Rol) => void
  onToggle: (rol: Rol) => void
  onEliminar: (rol: Rol) => void
}

export function RolesTable({
  roles,
  puedeEjecutar,
  onEditar,
  onToggle,
  onEliminar,
}: Props) {
  const puedeEliminar = (rol: Rol) =>
    puedeEjecutar && !rol.es_sistema && rol.usuarios_asignados === 0

  const puedeToggle = (rol: Rol) =>
    puedeEjecutar && !rol.es_sistema && rol.usuarios_asignados === 0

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
            <th className="px-4 py-3 text-right">Acciones</th>
          </tr>
        </thead>
        <tbody>
          {roles.map((rol) => (
            <tr key={rol.id} className="border-t">
              <td className="px-4 py-3 font-mono text-xs">{rol.clave}</td>
              <td className="px-4 py-3">{rol.nombre}</td>
              <td className="px-4 py-3 text-muted-foreground">
                {rol.descripcion || "—"}
              </td>
              <td className="px-4 py-3">
                {rol.usuarios_asignados === 0 ? (
                  <span className="text-muted-foreground">0</span>
                ) : (
                  <Badge variant="secondary">{rol.usuarios_asignados}</Badge>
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
              <td className="px-4 py-3">
                <div className="flex justify-end gap-1">
                  <Button
                    size="sm"
                    variant="ghost"
                    disabled={!puedeEjecutar}
                    onClick={() => onEditar(rol)}
                    title="Editar rol y permisos"
                  >
                    <PencilSimpleIcon className="size-4" />
                  </Button>

                  {!rol.es_sistema && (
                    <>
                      <Button
                        size="sm"
                        variant="ghost"
                        disabled={!puedeToggle(rol)}
                        title={
                          rol.usuarios_asignados > 0
                            ? "No puedes cambiar el estado con usuarios asignados"
                            : undefined
                        }
                        onClick={() => onToggle(rol)}
                      >
                        <PowerIcon className="size-4" />
                      </Button>
                      <Button
                        size="sm"
                        variant="ghost"
                        disabled={!puedeEliminar(rol)}
                        title={
                          rol.usuarios_asignados > 0
                            ? "No puedes eliminar con usuarios asignados"
                            : undefined
                        }
                        onClick={() => onEliminar(rol)}
                      >
                        <TrashIcon className="size-4 text-destructive" />
                      </Button>
                    </>
                  )}
                </div>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}
