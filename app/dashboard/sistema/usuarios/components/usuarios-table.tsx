// app/dashboard/sistema/usuarios/components/usuarios-table.tsx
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
  ShieldCheckIcon,
  PowerIcon,
  SignInIcon,
  SignOutIcon,
  LockSimpleIcon,
  KeyIcon,
} from "@phosphor-icons/react"
import type { Usuario } from "../types"

type Props = {
  usuarios: Usuario[]
  usuarioActualId: number
  puedeEjecutar: boolean
  puedeRoles: boolean
  onEditar: (u: Usuario) => void
  onRoles: (u: Usuario) => void
  onPermisosExtra: (u: Usuario) => void
  onCambiarEstado: (u: Usuario) => void
}

export function UsuariosTable({
  usuarios,
  usuarioActualId,
  puedeEjecutar,
  puedeRoles,
  onEditar,
  onRoles,
  onPermisosExtra,
  onCambiarEstado,
}: Props) {
  return (
    <div className="overflow-x-auto rounded border">
      <table className="w-full text-sm">
        <thead className="bg-muted/50">
          <tr className="text-left">
            <th className="px-4 py-3">Usuario</th>
            <th className="px-4 py-3">Nombre completo</th>
            <th className="px-4 py-3">Tipo</th>
            <th className="px-4 py-3">Roles</th>
            <th className="px-4 py-3">Estado</th>
          </tr>
        </thead>
        <tbody>
          {usuarios.map((u) => {
            const esMismoUsuario = u.id === usuarioActualId
            const estaActivo = u.estado === "ACTIVO"

            return (
              <ContextMenu key={u.id}>
                <ContextMenuTrigger
                  render={
                    <tr className="cursor-context-menu border-t hover:bg-muted/40" />
                  }
                >
                  <td className="px-4 py-3 font-mono text-xs">{u.usuario}</td>
                  <td className="px-4 py-3">{u.full_name}</td>
                  <td className="px-4 py-3">
                    {u.api_externa ? (
                      <Badge variant="outline">Autocab</Badge>
                    ) : (
                      <Badge variant="secondary">Local</Badge>
                    )}
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex flex-wrap gap-1">
                      {u.roles.length === 0 ? (
                        <span className="text-xs text-muted-foreground">
                          Sin roles
                        </span>
                      ) : (
                        u.roles.map((r) => (
                          <Badge
                            key={r.id}
                            variant="outline"
                            className="text-xs"
                          >
                            {r.clave}
                          </Badge>
                        ))
                      )}
                    </div>
                  </td>
                  <td className="px-4 py-3">
                    {u.estado === "ACTIVO" ? (
                      <Badge className="bg-green-100 text-green-800 hover:bg-green-100">
                        Activo
                      </Badge>
                    ) : u.estado === "BLOQUEADO" ? (
                      <Badge variant="destructive">Bloqueado</Badge>
                    ) : u.estado === "INACTIVO" ? (
                      <Badge variant="secondary">Inactivo</Badge>
                    ) : (
                      <Badge variant="outline">{u.estado}</Badge>
                    )}
                  </td>
                </ContextMenuTrigger>

                <ContextMenuContent className="w-52">
                  <ContextMenuItem
                    disabled={!puedeEjecutar}
                    onClick={() => onEditar(u)}
                  >
                    <PencilSimpleIcon className="mr-2 size-4" />
                    Editar datos
                  </ContextMenuItem>

                  <ContextMenuItem
                    disabled={!puedeRoles || esMismoUsuario}
                    onClick={() => onRoles(u)}
                    title={
                      esMismoUsuario
                        ? "No puedes modificar tus propios roles"
                        : undefined
                    }
                  >
                    <ShieldCheckIcon className="mr-2 size-4" />
                    Asignar roles
                  </ContextMenuItem>

                  <ContextMenuItem
                    disabled={!puedeEjecutar || esMismoUsuario}
                    onClick={() => onPermisosExtra(u)}
                    title={
                      esMismoUsuario
                        ? "No puedes modificar tus propios permisos"
                        : undefined
                    }
                  >
                    <KeyIcon className="mr-2 size-4" />
                    Permisos adicionales
                  </ContextMenuItem>

                  <ContextMenuSeparator />

                  <ContextMenuItem
                    disabled={!puedeEjecutar || esMismoUsuario}
                    onClick={() => onCambiarEstado(u)}
                    title={
                      esMismoUsuario
                        ? "No puedes cambiar tu propio estado"
                        : undefined
                    }
                  >
                    {estaActivo ? (
                      <>
                        <LockSimpleIcon className="mr-2 size-4" />
                        Desactivar
                      </>
                    ) : (
                      <>
                        <SignInIcon className="mr-2 size-4" />
                        Activar
                      </>
                    )}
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
