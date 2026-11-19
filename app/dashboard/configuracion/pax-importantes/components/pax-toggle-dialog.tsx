// app/dashboard/configuracion/paximportantes/components/pax-toggle-dialog.tsx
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

export function PaxToggleDialog({ target, onClose, onDone, onError }: Props) {
  const [saving, setSaving] = useState(false)

  const confirmar = async () => {
    if (!target) return
    setSaving(true)
    const nuevoEstado = target.estado === "ACTIVO" ? "INACTIVO" : "ACTIVO"
    const accion = nuevoEstado === "ACTIVO" ? "activado" : "desactivado"

    try {
      await paxApi.cambiarEstado(target.id, nuevoEstado)
      notify.success(
        `Pasajero ${accion}`,
        `${target.nombre} se ${accion} correctamente`
      )
      onClose()
      onDone()
    } catch (e: any) {
      const msg = e.message || "Error cambiando estado"
      onClose()
      onError(msg)
      notify.error(`No se pudo ${accion}`, msg)
    } finally {
      setSaving(false)
    }
  }

  const estaActivo = target?.estado === "ACTIVO"

  return (
    <AlertDialog open={!!target} onOpenChange={(o) => !o && onClose()}>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>
            {estaActivo ? "Desactivar pasajero" : "Activar pasajero"}
          </AlertDialogTitle>
          <AlertDialogDescription>
            {estaActivo
              ? `El pasajero ${target?.nombre} ya no aparecerá como importante en las alertas.`
              : `El pasajero ${target?.nombre} volverá a aparecer como importante.`}
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel disabled={saving}>Cancelar</AlertDialogCancel>
          <AlertDialogAction onClick={confirmar} disabled={saving}>
            {saving ? "Aplicando..." : estaActivo ? "Desactivar" : "Activar"}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  )
}
