// app/dashboard/sistema/usuarios/components/usuario-permisos-extra-dialog.tsx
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
import { PermisosSelector } from "@/components/permisos-selector"
import { notify } from "@/lib/toast"
import type { Usuario } from "../types"
import { CircleNotchIcon } from "@phosphor-icons/react"

type Props = {
  usuario: Usuario | null
  onClose: () => void
  onSaved: (affectedUserId: number) => void
}

export function UsuarioPermisosExtraDialog({
  usuario,
  onClose,
  onSaved,
}: Props) {
  const [permisos, setPermisos] = useState<Record<string, string[]>>({})
  const [recursosDisponibles, setRecursosDisponibles] = useState<string[]>([])
  const [loading, setLoading] = useState(false)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    if (!usuario) return

    setError(null)
    setLoading(true)

    fetch(`/api/sistema/usuarios/${usuario.id}/permisos-individuales`, {
      cache: "no-store",
    })
      .then((r) => r.json())
      .then((data) => {
        setRecursosDisponibles(data.recursos_disponibles || [])
        setPermisos(data.asignados || {})
      })
      .catch((e) => setError(e.message || "Error cargando permisos"))
      .finally(() => setLoading(false))
  }, [usuario])

  const guardar = async () => {
    if (!usuario) return
    setSaving(true)
    setError(null)
    try {
      const res = await fetch(
        `/api/sistema/usuarios/${usuario.id}/permisos-individuales`,
        {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ permisos }),
        }
      )
      if (!res.ok) {
        const data = await res.json().catch(() => ({}))
        throw new Error(data.detail || "Error guardando permisos")
      }
      const total = Object.keys(permisos).length
      notify.success(
        "Permisos actualizados",
        total === 0
          ? `${usuario.full_name} no tiene permisos adicionales`
          : `${total} recurso(s) con permiso adicional para ${usuario.full_name}`
      )
      onClose()
      onSaved(usuario.id)
    } catch (e: any) {
      const msg = e.message || "Error inesperado"
      setError(msg)
      notify.error("No se pudieron guardar los permisos", msg)
    } finally {
      setSaving(false)
    }
  }

  return (
    <Dialog open={!!usuario} onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="max-w-3xl">
        <DialogHeader>
          <DialogTitle>
            Permisos adicionales de {usuario?.full_name}
          </DialogTitle>
          <DialogDescription>
            Estos permisos se suman a los que ya tiene por sus roles. Nunca los
            reemplazan.
          </DialogDescription>
        </DialogHeader>

        {loading ? (
          <div
            role="status"
            aria-live="polite"
            className="flex min-h-62.5 flex-col items-center justify-center gap-6 rounded-lg border bg-background p-8"
          >
            <div className="flex h-12 w-12 items-center justify-center rounded-full bg-muted">
              <CircleNotchIcon
                aria-hidden="true"
                className="h-5 w-5 animate-spin text-muted-foreground"
              />
            </div>

            <div className="space-y-2 text-center">
              <p className="text-sm font-medium text-foreground">
                Cargando permisos...
              </p>

              <p className="text-xs text-muted-foreground">
                Estamos preparando la información...
              </p>
            </div>
          </div>
        ) : error ? (
          <div className="rounded border border-destructive/50 bg-destructive/10 p-3 text-sm text-destructive">
            {error}
          </div>
        ) : (
          <>
            <PermisosSelector
              recursos={recursosDisponibles}
              draft={permisos}
              onChange={setPermisos}
            />
            <p className="text-xs text-muted-foreground">
              {Object.keys(permisos).length} recurso(s) con permiso adicional
            </p>
          </>
        )}

        <DialogFooter>
          <Button variant="outline" onClick={onClose} disabled={saving}>
            Cancelar
          </Button>
          <Button onClick={guardar} disabled={saving || loading}>
            {saving ? "Guardando..." : "Guardar permisos"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
