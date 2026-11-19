// app/dashboard/sistema/usuarios/components/usuario-importar-dialog.tsx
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
import type { AutocabUsuario, UsuarioImportadoForm } from "../types"
import { CircleNotchIcon } from "@phosphor-icons/react"

type Props = {
  open: boolean
  onOpenChange: (open: boolean) => void
  onSaved: () => void
}

export function UsuarioImportarDialog({ open, onOpenChange, onSaved }: Props) {
  const [paso, setPaso] = useState<"seleccionar" | "completar">("seleccionar")
  const [disponibles, setDisponibles] = useState<AutocabUsuario[]>([])
  const [incluirBots, setIncluirBots] = useState(false)
  const [loading, setLoading] = useState(false)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [busqueda, setBusqueda] = useState("")
  const [seleccionado, setSeleccionado] = useState<AutocabUsuario | null>(null)
  const [form, setForm] = useState<UsuarioImportadoForm>({
    id_api_externa: "",
    full_name: "",
    correo: "",
    cargo: "",
    departamento: "",
    anexo: "",
    telefono: "",
  })

  const cargarDisponibles = async (bots: boolean) => {
    setLoading(true)
    setError(null)
    try {
      const data = await usuariosApi.listarAutocabDisponibles(bots)
      setDisponibles(data)
    } catch (e: any) {
      // Solo inline: no spamear toasts cada vez que se abre el dialog
      setError(e.message || "Error cargando usuarios de Autocab")
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    if (!open) return
    setPaso("seleccionar")
    setSeleccionado(null)
    setBusqueda("")
    setIncluirBots(false)
    cargarDisponibles(false)
  }, [open])

  const seleccionar = (u: AutocabUsuario) => {
    setSeleccionado(u)
    setForm({
      id_api_externa: u.id_api_externa,
      full_name: u.full_name,
      correo: u.email || "",
      cargo: "",
      departamento: "",
      anexo: u.extension || "",
      telefono: u.mobile || "",
    })
    setPaso("completar")
  }

  const importar = async () => {
    setSaving(true)
    setError(null)
    try {
      await usuariosApi.importar(form)
      notify.success(
        "Usuario importado",
        `${form.full_name || seleccionado?.username} se importó desde Autocab`
      )
      onOpenChange(false)
      onSaved()
    } catch (e: any) {
      const msg = e.message || "Error importando"
      setError(msg)
      notify.error("No se pudo importar el usuario", msg)
    } finally {
      setSaving(false)
    }
  }

  const filtrados = disponibles.filter((u) => {
    const q = busqueda.toLowerCase().trim()
    if (!q) return true
    return (
      u.username.toLowerCase().includes(q) ||
      u.full_name.toLowerCase().includes(q) ||
      (u.email ?? "").toLowerCase().includes(q)
    )
  })

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-4xl">
        <DialogHeader>
          <DialogTitle>
            {paso === "seleccionar"
              ? "Importar usuario desde Autocab"
              : "Completar datos del usuario"}
          </DialogTitle>
          <DialogDescription>
            {paso === "seleccionar"
              ? "Selecciona el usuario de Autocab que quieres importar"
              : "Revisa y completa los datos antes de importar"}
          </DialogDescription>
        </DialogHeader>

        {error && (
          <div className="rounded border border-destructive/50 bg-destructive/10 p-3 text-sm text-destructive">
            {error}
          </div>
        )}

        {paso === "seleccionar" ? (
          <>
            <div className="flex items-center gap-3">
              <Input
                placeholder="Buscar por usuario, nombre o email..."
                value={busqueda}
                onChange={(e) => setBusqueda(e.target.value)}
              />
              <label className="flex cursor-pointer items-center gap-2 text-sm whitespace-nowrap">
                <input
                  type="checkbox"
                  checked={incluirBots}
                  onChange={(e) => {
                    setIncluirBots(e.target.checked)
                    cargarDisponibles(e.target.checked)
                  }}
                />
                Mostrar bots
              </label>
            </div>

            <div className="max-h-[50vh] overflow-y-auto rounded border">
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
                      Cargando desde Autocab...
                    </p>

                    <p className="text-xs text-muted-foreground">
                      Estamos preparando la información...
                    </p>
                  </div>
                </div>
              ) : filtrados.length === 0 ? (
                <div className="py-10 text-center text-muted-foreground">
                  No hay usuarios disponibles
                </div>
              ) : (
                <table className="w-full text-sm">
                  <thead className="bg-muted/50">
                    <tr className="text-left">
                      <th className="px-3 py-2">Usuario</th>
                      <th className="px-3 py-2">Nombre</th>
                      <th className="px-3 py-2">Email</th>
                      <th className="px-3 py-2"></th>
                    </tr>
                  </thead>
                  <tbody>
                    {filtrados.map((u) => (
                      <tr key={u.id_api_externa} className="border-t">
                        <td className="px-3 py-2 font-mono text-xs">
                          {u.username}
                        </td>
                        <td className="px-3 py-2">{u.full_name}</td>
                        <td className="px-3 py-2 text-muted-foreground">
                          {u.email || "—"}
                        </td>
                        <td className="px-3 py-2 text-right">
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => seleccionar(u)}
                          >
                            Seleccionar
                          </Button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </div>
          </>
        ) : (
          <div className="space-y-4">
            <div className="rounded border bg-muted/30 p-3 text-sm">
              <p>
                <strong>Usuario Autocab:</strong> {seleccionado?.username}
              </p>
              <p>
                <strong>ID Autocab:</strong> {form.id_api_externa}
              </p>
            </div>

            <div>
              <Label>Nombre completo *</Label>
              <Input
                value={form.full_name}
                onChange={(e) =>
                  setForm({ ...form, full_name: e.target.value })
                }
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
                  onChange={(e) =>
                    setForm({ ...form, telefono: e.target.value })
                  }
                />
              </div>
            </div>
          </div>
        )}

        <DialogFooter>
          {paso === "completar" && (
            <Button
              variant="outline"
              onClick={() => setPaso("seleccionar")}
              disabled={saving}
              className="mr-auto"
            >
              Volver
            </Button>
          )}
          <Button
            variant="outline"
            onClick={() => onOpenChange(false)}
            disabled={saving}
          >
            Cancelar
          </Button>
          {paso === "completar" && (
            <Button onClick={importar} disabled={saving}>
              {saving ? "Importando..." : "Importar"}
            </Button>
          )}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
