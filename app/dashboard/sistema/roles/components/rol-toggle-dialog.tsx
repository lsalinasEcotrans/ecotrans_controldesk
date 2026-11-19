// app/dashboard/sistema/roles/components/rol-toggle-dialog.tsx
"use client"

import { useState } from "react"
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog"
import { notify } from "@/lib/toast"
import { rolesApi } from "../services/roles-api"
import type { Rol } from "../types"

type Props = {
  target: Rol | null
  onClose: () => void
  onDone: () => void
  onError: (msg: string) => void
}

export function RolToggleDialog({ target, onClose, onDone, onError }: Props) {
  const [saving, setSaving] = useState(false)

  const confirmar = async () => {
    if (!target) return
    setSaving(true)
    const accion = target.activo ? "desactivado" : "activado"
    try {
      await rolesApi.cambiarEstado(target.id, !target.activo)
      notify.success(
        `Rol ${accion}`,
        `${target.nombre} se ${accion} correctamente`
      )
      onClose()
      onDone()
    } catch (e: any) {
      const msg = e.message || "Error cambiando estado"
      onClose()
      onError(msg)
      notify.error(
        `No se pudo ${target.activo ? "desactivar" : "activar"} el rol`,
        msg
      )
    } finally {
      setSaving(false)
    }
  }

  return (
    <AlertDialog open={!!target} onOpenChange={(o) => !o && onClose()}>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>
            {target?.activo ? "Desactivar rol" : "Activar rol"}
          </AlertDialogTitle>
          <AlertDialogDescription>
            {target?.activo
              ? `El rol ${target.nombre} dejará de estar disponible para asignación.`
              : `El rol ${target?.nombre} volverá a estar disponible.`}
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel disabled={saving}>Cancelar</AlertDialogCancel>
          <AlertDialogAction onClick={confirmar} disabled={saving}>
            {saving
              ? "Aplicando..."
              : target?.activo
                ? "Desactivar"
                : "Activar"}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  )
}
