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
      onClose()
      onDone()
    } catch (e: any) {
      onClose()
      onError(e.message || "Error eliminando")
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
