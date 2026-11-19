// app/dashboard/sistema/usuarios/components/usuario-form-local-dialog.tsx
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
import type { UsuarioLocalForm } from "../types"

type Props = {
  open: boolean
  onOpenChange: (open: boolean) => void
  onSaved: () => void
}

const EMPTY: UsuarioLocalForm = {
  usuario: "",
  password: "",
  full_name: "",
  correo: "",
  cargo: "",
  departamento: "",
  anexo: "",
  telefono: "",
}

export function UsuarioFormLocalDialog({ open, onOpenChange, onSaved }: Props) {
  const [form, setForm] = useState<UsuarioLocalForm>(EMPTY)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    if (open) {
      setForm(EMPTY)
      setError(null)
    }
  }, [open])

  const guardar = async () => {
    setSaving(true)
    setError(null)
    try {
      await usuariosApi.crearLocal(form)
      notify.success(
        "Usuario creado",
        `${form.full_name || form.usuario} se creó correctamente`
      )
      onOpenChange(false)
      onSaved()
    } catch (e: any) {
      const msg = e.message || "Error inesperado"
      setError(msg)
      notify.error("No se pudo crear el usuario", msg)
    } finally {
      setSaving(false)
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl">
        <DialogHeader>
          <DialogTitle>Crear usuario local</DialogTitle>
          <DialogDescription>
            Usuario que se autentica con contraseña propia (no requiere Autocab)
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4">
          <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
            <div>
              <Label htmlFor="usuario">Usuario *</Label>
              <Input
                id="usuario"
                value={form.usuario}
                onChange={(e) =>
                  setForm({ ...form, usuario: e.target.value.toLowerCase() })
                }
                placeholder="Ej: admin"
              />
            </div>
            <div>
              <Label htmlFor="password">Contraseña *</Label>
              <Input
                id="password"
                type="password"
                value={form.password}
                onChange={(e) => setForm({ ...form, password: e.target.value })}
                placeholder="Mínimo 6 caracteres"
              />
            </div>
          </div>

          <div>
            <Label htmlFor="full_name">Nombre completo *</Label>
            <Input
              id="full_name"
              value={form.full_name}
              onChange={(e) => setForm({ ...form, full_name: e.target.value })}
              placeholder="Ej: Juan Pérez"
            />
          </div>

          <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
            <div>
              <Label htmlFor="correo">Correo</Label>
              <Input
                id="correo"
                type="email"
                value={form.correo}
                onChange={(e) => setForm({ ...form, correo: e.target.value })}
              />
            </div>
            <div>
              <Label htmlFor="cargo">Cargo</Label>
              <Input
                id="cargo"
                value={form.cargo}
                onChange={(e) => setForm({ ...form, cargo: e.target.value })}
              />
            </div>
          </div>

          <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
            <div>
              <Label htmlFor="departamento">Departamento</Label>
              <Input
                id="departamento"
                value={form.departamento}
                onChange={(e) =>
                  setForm({ ...form, departamento: e.target.value })
                }
              />
            </div>
            <div>
              <Label htmlFor="anexo">Anexo</Label>
              <Input
                id="anexo"
                value={form.anexo}
                onChange={(e) => setForm({ ...form, anexo: e.target.value })}
              />
            </div>
            <div>
              <Label htmlFor="telefono">Teléfono</Label>
              <Input
                id="telefono"
                value={form.telefono}
                onChange={(e) => setForm({ ...form, telefono: e.target.value })}
              />
            </div>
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
            {saving ? "Creando..." : "Crear usuario"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
