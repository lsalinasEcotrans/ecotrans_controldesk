// app/dashboard/sistema/usuarios/components/usuario-roles-dialog.tsx
"use client"

import { useEffect, useState } from "react"
import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { Badge } from "@/components/ui/badge"
import { notify } from "@/lib/toast"
import { usuariosApi } from "../services/usuarios-api"
import type { RolResumen, Usuario } from "../types"

type Props = {
  usuario: Usuario | null
  rolesDisponibles: RolResumen[]
  actorEsSuperusuario: boolean
  onClose: () => void
  onSaved: (affectedUserId: number) => void
}

export function UsuarioRolesDialog({
  usuario,
  rolesDisponibles,
  actorEsSuperusuario,
  onClose,
  onSaved,
}: Props) {
  const [seleccionados, setSeleccionados] = useState<Set<number>>(new Set())
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    if (!usuario) return
    setSeleccionados(new Set(usuario.roles.map((r) => r.id)))
    setError(null)
  }, [usuario])

  const toggle = (rolId: number) => {
    setSeleccionados((prev) => {
      const next = new Set(prev)
      if (next.has(rolId)) next.delete(rolId)
      else next.add(rolId)
      return next
    })
  }

  const guardar = async () => {
    if (!usuario) return
    setSaving(true)
    setError(null)
    try {
      await usuariosApi.asignarRoles(usuario.id, Array.from(seleccionados))
      const total = seleccionados.size
      notify.success(
        "Roles actualizados",
        total === 0
          ? `${usuario.full_name} ya no tiene roles asignados`
          : `${total} rol(es) asignado(s) a ${usuario.full_name}`
      )
      onClose()
      onSaved(usuario.id)
    } catch (e: any) {
      const msg = e.message || "Error inesperado"
      setError(msg)
      notify.error("No se pudieron actualizar los roles", msg)
    } finally {
      setSaving(false)
    }
  }

  return (
    <Dialog open={!!usuario} onOpenChange={(o) => !o && onClose()}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Roles de {usuario?.full_name}</DialogTitle>
          <DialogDescription>
            Marca los roles que tendrá este usuario en la intranet
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-2">
          {rolesDisponibles.map((rol) => {
            const marcado = seleccionados.has(rol.id)
            const esSuper = rol.clave === "SUPERUSUARIO"
            const bloqueado = esSuper && !actorEsSuperusuario

            return (
              <label
                key={rol.id}
                className={`flex items-center gap-3 rounded border p-3 ${
                  bloqueado
                    ? "cursor-not-allowed opacity-60"
                    : "cursor-pointer hover:bg-muted/40"
                }`}
              >
                <input
                  type="checkbox"
                  className="size-4 cursor-pointer"
                  checked={marcado}
                  disabled={bloqueado}
                  onChange={() => toggle(rol.id)}
                />
                <div className="flex flex-1 items-center justify-between">
                  <div>
                    <span className="font-medium">{rol.nombre}</span>
                    <span className="ml-2 text-xs text-muted-foreground">
                      {rol.clave}
                    </span>
                  </div>
                  {esSuper && (
                    <Badge variant="outline" className="text-xs">
                      Solo superadmins
                    </Badge>
                  )}
                </div>
              </label>
            )
          })}
        </div>

        {error && <p className="text-sm text-destructive">{error}</p>}

        <DialogFooter>
          <Button variant="outline" onClick={onClose} disabled={saving}>
            Cancelar
          </Button>
          <Button onClick={guardar} disabled={saving}>
            {saving ? "Guardando..." : "Guardar roles"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
