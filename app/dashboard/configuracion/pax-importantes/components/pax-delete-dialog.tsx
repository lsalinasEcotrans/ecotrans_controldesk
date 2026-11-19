// app/dashboard/configuracion/paximportantes/components/pax-delete-dialog.tsx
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
import { paxApi } from "../services/pax-api"
import type { PaxImportante } from "../types"

type Props = {
  target: PaxImportante | null
  onClose: () => void
  onDone: () => void
  onError: (msg: string) => void
}

export function PaxDeleteDialog({ target, onClose, onDone, onError }: Props) {
  const [saving, setSaving] = useState(false)

  const confirmar = async () => {
    if (!target) return
    setSaving(true)
    try {
      await paxApi.eliminar(target.id)
      notify.success(
        "Pasajero eliminado",
        `${target.nombre} se eliminó correctamente`
      )
      onClose()
      onDone()
    } catch (e: any) {
      const msg = e.message || "Error eliminando"
      onClose()
      onError(msg)
      notify.error("No se pudo eliminar", msg)
    } finally {
      setSaving(false)
    }
  }

  return (
    <AlertDialog open={!!target} onOpenChange={(o) => !o && onClose()}>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>Eliminar pasajero</AlertDialogTitle>
          <AlertDialogDescription>
            ¿Estás seguro de eliminar a <strong>{target?.nombre}</strong>? Esta
            acción no se puede deshacer.
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel disabled={saving}>Cancelar</AlertDialogCancel>
          <AlertDialogAction
            onClick={confirmar}
            disabled={saving}
            className="text-destructive-foreground bg-destructive hover:bg-destructive/90"
          >
            {saving ? "Eliminando..." : "Eliminar"}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  )
}
