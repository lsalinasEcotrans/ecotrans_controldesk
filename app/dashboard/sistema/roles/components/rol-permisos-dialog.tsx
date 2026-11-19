// app/dashboard/sistema/roles/components/rol-permisos-dialog.tsx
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
import { rolesApi } from "../services/roles-api"
import type { Rol } from "../types"
import { CircleNotchIcon } from "@phosphor-icons/react"

type Props = {
  rol: Rol | null
  onClose: () => void
  onSaved: (afectaUsuarioActual: boolean) => void
}

export function RolPermisosDialog({ rol, onClose, onSaved }: Props) {
  const [permisos, setPermisos] = useState<Record<string, string[]>>({})
  const [recursos, setRecursos] = useState<string[]>([])
  const [loading, setLoading] = useState(false)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    if (!rol) return
    setLoading(true)
    setError(null)
    rolesApi
      .obtenerPermisos(rol.id)
      .then((data) => {
        setRecursos(data.recursos_disponibles || [])
        setPermisos(data.asignados || {})
      })
      .catch((e) => setError(e.message || "Error cargando permisos"))
      .finally(() => setLoading(false))
  }, [rol])

  const guardar = async () => {
    if (!rol) return
    setSaving(true)
    setError(null)
    try {
      const result = await rolesApi.guardarPermisos(rol.id, permisos)
      const total = Object.keys(permisos).length
      const mensaje = `${total} recurso(s) asignados a ${rol.nombre}`

      notify.success(
        result.afecta_usuario_actual
          ? "Permisos actualizados (afecta tu sesión)"
          : "Permisos actualizados",
        result.afecta_usuario_actual
          ? `${mensaje}. Tus permisos serán recargados.`
          : mensaje
      )

      onClose()
      onSaved(result.afecta_usuario_actual === true)
    } catch (e: any) {
      const msg = e.message || "Error inesperado"
      setError(msg)
      notify.error("No se pudieron guardar los permisos", msg)
    } finally {
      setSaving(false)
    }
  }

  return (
    <Dialog open={!!rol} onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="max-w-3xl">
        <DialogHeader>
          <DialogTitle>Permisos de {rol?.nombre}</DialogTitle>
          <DialogDescription>
            Marca los recursos que este rol puede ver y ejecutar. Al marcar
            &quot;Ejecutar&quot; se activa automáticamente &quot;Ver&quot;.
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
              recursos={recursos}
              draft={permisos}
              onChange={setPermisos}
            />
            <p className="text-xs text-muted-foreground">
              {Object.keys(permisos).length} recurso(s) con permiso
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
