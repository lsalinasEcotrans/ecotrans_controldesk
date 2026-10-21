// components/permisos-selector.tsx
"use client"

import { appMenu } from "@/config/app-menu"

type Props = {
  recursos: string[]
  draft: Record<string, string[]>
  onChange: (draft: Record<string, string[]>) => void
  disabled?: boolean
}

export function PermisosSelector({
  recursos,
  draft,
  onChange,
  disabled,
}: Props) {
  const toggleAccion = (recurso: string, accion: string) => {
    const actuales = new Set(draft[recurso] || [])
    if (actuales.has(accion)) {
      actuales.delete(accion)
      if (accion === "VER") actuales.delete("EJECUTAR")
    } else {
      actuales.add(accion)
      if (accion === "EJECUTAR") actuales.add("VER")
    }
    const next = { ...draft }
    if (actuales.size === 0) delete next[recurso]
    else next[recurso] = Array.from(actuales)
    onChange(next)
  }

  const toggleGrupo = (keys: string[], marcar: boolean) => {
    const next = { ...draft }
    for (const k of keys) {
      if (marcar) next[k] = ["VER"]
      else delete next[k]
    }
    onChange(next)
  }

  return (
    <div className="max-h-[55vh] space-y-4 overflow-y-auto rounded border p-3">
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
          <div key={grupo.key} className="space-y-1">
            <div className="flex items-center gap-3 border-b pb-1.5">
              <input
                type="checkbox"
                className="size-4 cursor-pointer"
                disabled={disabled}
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

            <div className="space-y-0.5 pl-7">
              {hijos.map((item) => {
                const acciones = draft[item.key] || []
                const tieneVer = acciones.includes("VER")
                const tieneEjecutar = acciones.includes("EJECUTAR")

                return (
                  <div
                    key={item.key}
                    className="flex items-center justify-between rounded px-2 py-1 hover:bg-muted/50"
                  >
                    <span className="text-sm">{item.title}</span>
                    <div className="flex items-center gap-4 text-xs">
                      <label className="flex cursor-pointer items-center gap-1.5">
                        <input
                          type="checkbox"
                          className="size-4 cursor-pointer"
                          disabled={disabled}
                          checked={tieneVer}
                          onChange={() => toggleAccion(item.key, "VER")}
                        />
                        <span>Ver</span>
                      </label>
                      <label className="flex cursor-pointer items-center gap-1.5">
                        <input
                          type="checkbox"
                          className="size-4 cursor-pointer"
                          disabled={disabled}
                          checked={tieneEjecutar}
                          onChange={() => toggleAccion(item.key, "EJECUTAR")}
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
  )
}
