// app/dashboard/sistema/roles/components/rol-permisos-dialog.tsx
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
import { appMenu } from "@/config/app-menu"
import { rolesApi } from "../services/roles-api"
import type { PermisoRol, Rol } from "../types"

type Props = {
  rol: Rol | null
  onClose: () => void
  onSaved: () => void
}

export function RolPermisosDialog({ rol, onClose, onSaved }: Props) {
  const [loading, setLoading] = useState(false)
  const [saving, setSaving] = useState(false)
  const [recursos, setRecursos] = useState<string[]>([])
  const [draft, setDraft] = useState<Record<string, string[]>>({})
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    if (!rol) return
    setLoading(true)
    setError(null)
    rolesApi
      .obtenerPermisos(rol.id)
      .then((data: PermisoRol) => {
        setRecursos(data.recursos_disponibles)
        setDraft(data.asignados || {})
      })
      .catch((e) => setError(e.message || "Error cargando permisos"))
      .finally(() => setLoading(false))
  }, [rol])

  const toggleAccion = (recurso: string, accion: string) => {
    setDraft((prev) => {
      const actuales = new Set(prev[recurso] || [])
      if (actuales.has(accion)) {
        actuales.delete(accion)
        if (accion === "VER") actuales.delete("EJECUTAR")
      } else {
        actuales.add(accion)
        if (accion === "EJECUTAR") actuales.add("VER")
      }
      const next = { ...prev }
      if (actuales.size === 0) delete next[recurso]
      else next[recurso] = Array.from(actuales)
      return next
    })
  }

  const toggleGrupo = (keys: string[], marcar: boolean) => {
    setDraft((prev) => {
      const next = { ...prev }
      for (const k of keys) {
        if (marcar) next[k] = ["VER"]
        else delete next[k]
      }
      return next
    })
  }

  const guardar = async () => {
    if (!rol) return
    setSaving(true)
    setError(null)
    try {
      await rolesApi.guardarPermisos(rol.id, draft)
      onClose()
      onSaved()
    } catch (e: any) {
      setError(e.message || "Error inesperado")
    } finally {
      setSaving(false)
    }
  }

  return (
    <Dialog open={!!rol} onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="max-w-3xl">
        <DialogHeader>
          <DialogTitle>Permisos de {rol?.nombre}</DialogTitle>
          <DialogDescription>
            Marca los recursos que este rol puede ver y ejecutar. Al marcar
            &quot;Ejecutar&quot; se activa automáticamente &quot;Ver&quot;.
          </DialogDescription>
        </DialogHeader>

        {loading ? (
          <div className="py-10 text-center text-muted-foreground">
            Cargando permisos...
          </div>
        ) : error ? (
          <div className="rounded border border-destructive/50 bg-destructive/10 p-3 text-sm text-destructive">
            {error}
          </div>
        ) : (
          <div className="max-h-[60vh] space-y-6 overflow-y-auto pr-2">
            {appMenu.map((grupo) => {
              const hijos = (grupo.items || []).filter((it) =>
                recursos.includes(it.key)
              )
              if (hijos.length === 0) return null

              const marcados = hijos.filter((it) =>
                draft[it.key]?.includes("VER")
              ).length
              const todosMarcados = marcados === hijos.length
              const algunosMarcados = marcados > 0 && !todosMarcados

              return (
                <div key={grupo.key} className="space-y-2">
                  <div className="flex items-center justify-between border-b pb-2">
                    <div className="flex items-center gap-3">
                      <input
                        type="checkbox"
                        className="size-4 cursor-pointer"
                        checked={todosMarcados}
                        ref={(el) => {
                          if (el) el.indeterminate = algunosMarcados
                        }}
                        onChange={(e) =>
                          toggleGrupo(
                            hijos.map((it) => it.key),
                            e.target.checked
                          )
                        }
                      />
                      <h3 className="text-sm font-semibold">{grupo.title}</h3>
                      <span className="text-xs text-muted-foreground">
                        ({marcados}/{hijos.length})
                      </span>
                    </div>
                  </div>

                  <div className="space-y-1 pl-7">
                    {hijos.map((item) => {
                      const acciones = draft[item.key] || []
                      const tieneVer = acciones.includes("VER")
                      const tieneEjecutar = acciones.includes("EJECUTAR")
                      return (
                        <div
                          key={item.key}
                          className="flex items-center justify-between rounded px-2 py-1.5 hover:bg-muted/50"
                        >
                          <span className="text-sm">{item.title}</span>
                          <div className="flex items-center gap-4 text-xs">
                            <label className="flex cursor-pointer items-center gap-1.5">
                              <input
                                type="checkbox"
                                className="size-4 cursor-pointer"
                                checked={tieneVer}
                                onChange={() => toggleAccion(item.key, "VER")}
                              />
                              <span>Ver</span>
                            </label>
                            <label className="flex cursor-pointer items-center gap-1.5">
                              <input
                                type="checkbox"
                                className="size-4 cursor-pointer"
                                checked={tieneEjecutar}
                                onChange={() =>
                                  toggleAccion(item.key, "EJECUTAR")
                                }
                              />
                              <span>Ejecutar</span>
                            </label>
                          </div>
                        </div>
                      )
                    })}
                  </div>
                </div>
              )
            })}
          </div>
        )}

        <DialogFooter>
          <div className="mr-auto text-xs text-muted-foreground">
            {Object.keys(draft).length} recurso(s) con permiso
          </div>
          <Button variant="outline" onClick={onClose} disabled={saving}>
            Cancelar
          </Button>
          <Button onClick={guardar} disabled={saving || loading}>
            {saving ? "Guardando..." : "Guardar permisos"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
