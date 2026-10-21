// app/dashboard/sistema/usuarios/components/usuario-toggle-dialog.tsx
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
import { usuariosApi } from "../services/usuarios-api"
import type { Usuario } from "../types"

type Props = {
  target: Usuario | null
  onClose: () => void
  onDone: (affectedUserId: number) => void
  onError: (msg: string) => void
}

export function UsuarioToggleDialog({
  target,
  onClose,
  onDone,
  onError,
}: Props) {
  const [saving, setSaving] = useState(false)

  const confirmar = async () => {
    if (!target) return
    setSaving(true)
    const nuevoEstado = target.estado === "ACTIVO" ? "INACTIVO" : "ACTIVO"
    try {
      await usuariosApi.cambiarEstado(target.id, nuevoEstado)
      onClose()
      onDone(target.id)
    } catch (e: any) {
      onClose()
      onError(e.message || "Error cambiando estado")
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
            {estaActivo ? "Desactivar usuario" : "Activar usuario"}
          </AlertDialogTitle>
          <AlertDialogDescription>
            {estaActivo
              ? `${target?.full_name} no podrá iniciar sesión hasta que lo reactives.`
              : `${target?.full_name} podrá volver a iniciar sesión.`}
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
