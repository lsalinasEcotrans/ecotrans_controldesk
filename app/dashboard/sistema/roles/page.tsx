// app/dashboard/sistema/roles/page.tsx
"use client"

import { useState } from "react"
import { useUser } from "@/components/user-provider"
import { Button } from "@/components/ui/button"
import { PlusIcon } from "@phosphor-icons/react"
import { useRoles } from "./hooks/use-roles"
import { RolesTable } from "./components/roles-table"
import { RolFormDialog } from "./components/rol-form-dialog"
import { RolDeleteDialog } from "./components/rol-delete-dialog"
import { RolToggleDialog } from "./components/rol-toggle-dialog"
import { RolPermisosDialog } from "./components/rol-permisos-dialog"
import type { Rol } from "./types"

import { ChildrenLoader } from "@/components/children-loader"

export default function RolesPage() {
  const { hasPermiso, refreshUser } = useUser()
  const puedeVer = hasPermiso("sistema.roles", "VER")
  const puedeEjecutar = hasPermiso("sistema.roles", "EJECUTAR")

  const { roles, recursosDisponibles, loading, error, setError, recargar } =
    useRoles(puedeVer)

  const [formOpen, setFormOpen] = useState(false)
  const [editingRol, setEditingRol] = useState<Rol | null>(null)

  const [deleteTarget, setDeleteTarget] = useState<Rol | null>(null)
  const [toggleTarget, setToggleTarget] = useState<Rol | null>(null)
  const [permisosTarget, setPermisosTarget] = useState<Rol | null>(null)

  if (!puedeVer) {
    return (
      <div className="p-6">
        <p className="text-destructive">
          No tienes permiso para ver esta sección.
        </p>
      </div>
    )
  }

  const abrirCrear = () => {
    setEditingRol(null)
    setFormOpen(true)
  }

  const abrirEditar = (rol: Rol) => {
    setEditingRol(rol)
    setFormOpen(true)
  }

  return (
    <div className="space-y-6 p-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-semibold">Roles</h1>
          <p className="text-sm text-muted-foreground">
            Administración de roles y sus permisos
          </p>
        </div>
        {puedeEjecutar && (
          <Button onClick={abrirCrear}>
            <PlusIcon className="mr-2 size-4" /> Nuevo rol
          </Button>
        )}
      </div>

      {error && (
        <div className="rounded border border-destructive/50 bg-destructive/10 p-3 text-sm text-destructive">
          {error}
          <button
            className="ml-3 text-xs underline"
            onClick={() => setError(null)}
          >
            cerrar
          </button>
        </div>
      )}

      {loading ? (
        <ChildrenLoader />
      ) : roles.length === 0 ? (
        <div className="py-12 text-center text-muted-foreground">
          No hay roles registrados
        </div>
      ) : (
        <RolesTable
          roles={roles}
          puedeEjecutar={puedeEjecutar}
          onEditar={abrirEditar}
          onPermisos={(rol) => setPermisosTarget(rol)}
          onToggle={(rol) => setToggleTarget(rol)}
          onEliminar={(rol) => setDeleteTarget(rol)}
        />
      )}

      <RolFormDialog
        open={formOpen}
        editing={editingRol}
        onOpenChange={setFormOpen}
        onSaved={async () => {
          await recargar()
        }}
      />

      <RolDeleteDialog
        target={deleteTarget}
        onClose={() => setDeleteTarget(null)}
        onDone={recargar}
        onError={setError}
      />

      <RolToggleDialog
        target={toggleTarget}
        onClose={() => setToggleTarget(null)}
        onDone={recargar}
        onError={setError}
      />

      <RolPermisosDialog
        rol={permisosTarget}
        onClose={() => setPermisosTarget(null)}
        onSaved={async (afectaUsuarioActual: boolean) => {
          await recargar()
          if (afectaUsuarioActual) await refreshUser()
        }}
      />
    </div>
  )
}
