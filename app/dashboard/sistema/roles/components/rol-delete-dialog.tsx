// app/dashboard/sistema/roles/components/rol-delete-dialog.tsx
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

export function RolDeleteDialog({ target, onClose, onDone, onError }: Props) {
  const [saving, setSaving] = useState(false)

  const confirmar = async () => {
    if (!target) return
    setSaving(true)
    try {
      await rolesApi.eliminar(target.id)
      notify.success(
        "Rol eliminado",
        `${target.nombre} se eliminó correctamente`
      )
      onClose()
      onDone()
    } catch (e: any) {
      const msg = e.message || "Error eliminando"
      onClose()
      onError(msg)
      notify.error("No se pudo eliminar el rol", msg)
    } finally {
      setSaving(false)
    }
  }

  return (
    <AlertDialog open={!!target} onOpenChange={(o) => !o && onClose()}>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>Eliminar rol</AlertDialogTitle>
          <AlertDialogDescription>
            ¿Eliminar el rol <strong>{target?.nombre}</strong>? Esta acción no
            se puede deshacer.
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel disabled={saving}>Cancelar</AlertDialogCancel>
          <AlertDialogAction onClick={confirmar} disabled={saving}>
            {saving ? "Eliminando..." : "Eliminar"}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  )
}
