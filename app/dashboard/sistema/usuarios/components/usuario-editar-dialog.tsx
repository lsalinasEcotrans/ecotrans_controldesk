// app/dashboard/sistema/usuarios/components/usuario-editar-dialog.tsx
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
import { usuariosApi } from "../services/usuarios-api"
import type { Usuario, UsuarioUpdateForm } from "../types"

type Props = {
  usuario: Usuario | null
  onClose: () => void
  onSaved: (affectedUserId: number) => void
}

export function UsuarioEditarDialog({ usuario, onClose, onSaved }: Props) {
  const [form, setForm] = useState<UsuarioUpdateForm>({
    full_name: "",
    correo: "",
    cargo: "",
    departamento: "",
    anexo: "",
    telefono: "",
  })
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    if (!usuario) return
    setForm({
      full_name: usuario.full_name,
      correo: usuario.correo ?? "",
      cargo: usuario.cargo ?? "",
      departamento: usuario.departamento ?? "",
      anexo: usuario.anexo ?? "",
      telefono: usuario.telefono ?? "",
    })
    setError(null)
  }, [usuario])

  const guardar = async () => {
    if (!usuario) return
    setSaving(true)
    setError(null)
    try {
      await usuariosApi.actualizar(usuario.id, form)
      notify.success(
        "Usuario actualizado",
        `Los datos de ${form.full_name || usuario.full_name} se guardaron correctamente`
      )
      onClose()
      onSaved(usuario.id)
    } catch (e: any) {
      const msg = e.message || "Error inesperado"
      setError(msg)
      notify.error("No se pudo actualizar el usuario", msg)
    } finally {
      setSaving(false)
    }
  }

  return (
    <Dialog open={!!usuario} onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="max-w-2xl">
        <DialogHeader>
          <DialogTitle>Editar usuario</DialogTitle>
          <DialogDescription>
            {usuario?.usuario} — {usuario?.api_externa ? "Autocab" : "Local"}
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4">
          <div>
            <Label>Nombre completo *</Label>
            <Input
              value={form.full_name}
              onChange={(e) => setForm({ ...form, full_name: e.target.value })}
            />
          </div>

          <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
            <div>
              <Label>Correo</Label>
              <Input
                type="email"
                value={form.correo}
                onChange={(e) => setForm({ ...form, correo: e.target.value })}
              />
            </div>
            <div>
              <Label>Cargo</Label>
              <Input
                value={form.cargo}
                onChange={(e) => setForm({ ...form, cargo: e.target.value })}
              />
            </div>
          </div>

          <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
            <div>
              <Label>Departamento</Label>
              <Input
                value={form.departamento}
                onChange={(e) =>
                  setForm({ ...form, departamento: e.target.value })
                }
              />
            </div>
            <div>
              <Label>Anexo</Label>
              <Input
                value={form.anexo}
                onChange={(e) => setForm({ ...form, anexo: e.target.value })}
              />
            </div>
            <div>
              <Label>Teléfono</Label>
              <Input
                value={form.telefono}
                onChange={(e) => setForm({ ...form, telefono: e.target.value })}
              />
            </div>
          </div>

          {error && <p className="text-sm text-destructive">{error}</p>}
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={onClose} disabled={saving}>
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
