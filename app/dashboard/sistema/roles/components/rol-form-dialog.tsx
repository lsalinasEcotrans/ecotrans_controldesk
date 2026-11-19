// app/dashboard/sistema/roles/components/rol-form-dialog.tsx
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
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { notify } from "@/lib/toast"
import { rolesApi } from "../services/roles-api"
import type { Rol, RolFormData } from "../types"

type Props = {
  open: boolean
  editing: Rol | null
  onOpenChange: (open: boolean) => void
  onSaved: () => void
}

const EMPTY: RolFormData = { clave: "", nombre: "", descripcion: "" }

export function RolFormDialog({ open, editing, onOpenChange, onSaved }: Props) {
  const [form, setForm] = useState<RolFormData>(EMPTY)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    if (!open) return
    if (editing) {
      setForm({
        clave: editing.clave,
        nombre: editing.nombre,
        descripcion: editing.descripcion ?? "",
      })
    } else {
      setForm(EMPTY)
    }
    setError(null)
  }, [open, editing])

  const guardar = async () => {
    setSaving(true)
    setError(null)
    try {
      if (editing) {
        await rolesApi.actualizar(editing.id, {
          nombre: form.nombre,
          descripcion: form.descripcion || null,
        })
        notify.success(
          "Rol actualizado",
          `${form.nombre} se actualizó correctamente`
        )
      } else {
        await rolesApi.crear({
          clave: form.clave,
          nombre: form.nombre,
          descripcion: form.descripcion || null,
        })
        notify.success("Rol creado", `${form.nombre} se creó correctamente`)
      }
      onOpenChange(false)
      onSaved()
    } catch (e: any) {
      const msg = e.message || "Error inesperado"
      setError(msg)
      notify.error(
        editing ? "No se pudo actualizar el rol" : "No se pudo crear el rol",
        msg
      )
    } finally {
      setSaving(false)
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{editing ? "Editar rol" : "Nuevo rol"}</DialogTitle>
          <DialogDescription>
            {editing
              ? "Modifica el nombre o la descripción"
              : "Crea un nuevo rol personalizado"}
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4">
          <div>
            <Label htmlFor="clave">Clave</Label>
            <Input
              id="clave"
              value={form.clave}
              disabled={!!editing}
              onChange={(e) =>
                setForm({ ...form, clave: e.target.value.toUpperCase() })
              }
              placeholder="EJ: OPERADOR"
            />
            {editing && (
              <p className="mt-1 text-xs text-muted-foreground">
                La clave no se puede modificar
              </p>
            )}
          </div>

          <div>
            <Label htmlFor="nombre">Nombre</Label>
            <Input
              id="nombre"
              value={form.nombre}
              onChange={(e) => setForm({ ...form, nombre: e.target.value })}
              placeholder="Ej: Operador de flota"
            />
          </div>

          <div>
            <Label htmlFor="descripcion">Descripción</Label>
            <Input
              id="descripcion"
              value={form.descripcion}
              onChange={(e) =>
                setForm({ ...form, descripcion: e.target.value })
              }
              placeholder="Opcional"
            />
          </div>

          {error && <p className="text-sm text-destructive">{error}</p>}
        </div>

        <DialogFooter>
          <Button
            variant="outline"
            onClick={() => onOpenChange(false)}
            disabled={saving}
          >
            Cancelar
          </Button>
          <Button onClick={guardar} disabled={saving}>
            {saving ? "Guardando..." : "Guardar"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
