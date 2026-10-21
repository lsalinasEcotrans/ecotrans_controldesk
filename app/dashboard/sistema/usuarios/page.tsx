// app/dashboard/sistema/usuarios/page.tsx
"use client"

import { useEffect, useState } from "react"
import { useUser } from "@/components/user-provider"
import { Button } from "@/components/ui/button"
import { PlusIcon, DownloadSimpleIcon } from "@phosphor-icons/react"
import { useUsuarios } from "./hooks/use-usuarios"
import { UsuariosTable } from "./components/usuarios-table"
import { UsuarioFormLocalDialog } from "./components/usuario-form-local-dialog"
import { UsuarioImportarDialog } from "./components/usuario-importar-dialog"
import { UsuarioEditarDialog } from "./components/usuario-editar-dialog"
import { UsuarioRolesDialog } from "./components/usuario-roles-dialog"
import { UsuarioToggleDialog } from "./components/usuario-toggle-dialog"
import { UsuarioPermisosExtraDialog } from "./components/usuario-permisos-extra-dialog"
import type { RolResumen, Usuario } from "./types"

export default function UsuariosPage() {
  const { user, hasPermiso, refreshUser } = useUser()
  const puedeVer = hasPermiso("sistema.usuarios", "VER")
  const puedeEjecutar = hasPermiso("sistema.usuarios", "EJECUTAR")
  const puedeRoles = hasPermiso("sistema.roles", "EJECUTAR")
  const [permisosExtraTarget, setPermisosExtraTarget] =
    useState<Usuario | null>(null)

  const { usuarios, loading, error, setError, recargar } = useUsuarios(puedeVer)

  // Roles disponibles para el dialog de asignación
  const [rolesDisponibles, setRolesDisponibles] = useState<RolResumen[]>([])
  useEffect(() => {
    if (!puedeVer) return
    fetch("/api/sistema/roles", { cache: "no-store" })
      .then((r) => r.json())
      .then((data) => {
        const roles = (data.roles || [])
          .filter((r: any) => r.activo)
          .map((r: any) => ({ id: r.id, clave: r.clave, nombre: r.nombre }))
        setRolesDisponibles(roles)
      })
      .catch(() => {})
  }, [puedeVer])

  const [localOpen, setLocalOpen] = useState(false)
  const [importarOpen, setImportarOpen] = useState(false)
  const [editarTarget, setEditarTarget] = useState<Usuario | null>(null)
  const [rolesTarget, setRolesTarget] = useState<Usuario | null>(null)
  const [toggleTarget, setToggleTarget] = useState<Usuario | null>(null)

  if (!puedeVer) {
    return (
      <div className="p-6">
        <p className="text-destructive">
          No tienes permiso para ver esta sección.
        </p>
      </div>
    )
  }

  const puedeImportar = puedeEjecutar && user?.api_externa === true

  const onSaved = async (affectedUserId?: number) => {
    await recargar()
    // Solo refrescar el contexto si el cambio afecta al usuario actual
    if (affectedUserId === user?.id) {
      await refreshUser()
    }
  }

  return (
    <div className="space-y-6 p-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-semibold">Usuarios</h1>
          <p className="text-sm text-muted-foreground">
            Administración de usuarios y sus roles
          </p>
        </div>

        {puedeEjecutar && (
          <div className="flex gap-2">
            <Button onClick={() => setLocalOpen(true)}>
              <PlusIcon className="mr-2 size-4" /> Crear local
            </Button>
            <Button
              variant="outline"
              onClick={() => setImportarOpen(true)}
              disabled={!puedeImportar}
              title={
                !user?.api_externa
                  ? "Requiere sesión activa en Autocab"
                  : undefined
              }
            >
              <DownloadSimpleIcon className="mr-2 size-4" /> Importar
            </Button>
          </div>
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
        <div className="py-12 text-center text-muted-foreground">
          Cargando...
        </div>
      ) : usuarios.length === 0 ? (
        <div className="py-12 text-center text-muted-foreground">
          No hay usuarios registrados
        </div>
      ) : (
        <UsuariosTable
          usuarios={usuarios}
          usuarioActualId={user?.id ?? -1}
          puedeEjecutar={puedeEjecutar}
          puedeRoles={puedeRoles}
          onEditar={(u) => setEditarTarget(u)}
          onRoles={(u) => setRolesTarget(u)}
          onPermisosExtra={(u) => setPermisosExtraTarget(u)}
          onCambiarEstado={(u) => setToggleTarget(u)}
        />
      )}

      <UsuarioFormLocalDialog
        open={localOpen}
        onOpenChange={setLocalOpen}
        onSaved={onSaved}
      />

      <UsuarioImportarDialog
        open={importarOpen}
        onOpenChange={setImportarOpen}
        onSaved={onSaved}
      />

      <UsuarioEditarDialog
        usuario={editarTarget}
        onClose={() => setEditarTarget(null)}
        onSaved={onSaved}
      />

      <UsuarioRolesDialog
        usuario={rolesTarget}
        rolesDisponibles={rolesDisponibles}
        actorEsSuperusuario={user?.es_superusuario === true}
        onClose={() => setRolesTarget(null)}
        onSaved={onSaved}
      />

      <UsuarioPermisosExtraDialog
        usuario={permisosExtraTarget}
        onClose={() => setPermisosExtraTarget(null)}
        onSaved={onSaved}
      />

      <UsuarioToggleDialog
        target={toggleTarget}
        onClose={() => setToggleTarget(null)}
        onDone={onSaved}
        onError={setError}
      />
    </div>
  )
}
