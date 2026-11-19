// app/dashboard/herramientas/directorio/page.tsx
"use client"

import { useMemo, useState } from "react"
import useSWR from "swr"
import { Input } from "@/components/ui/input"
import {
  EnvelopeSimpleIcon,
  PhoneIcon,
  DeviceMobileIcon,
  MagnifyingGlassIcon,
  BuildingsIcon,
} from "@phosphor-icons/react"

import { ChildrenLoader } from "@/components/children-loader"

type Persona = {
  usuario: string
  full_name: string
  correo: string | null
  cargo: string | null
  departamento: string | null
  anexo: string | null
  telefono: string | null
}

async function fetchDirectorio(): Promise<Persona[]> {
  const res = await fetch("/api/herramientas/directorio", {
    cache: "no-store",
  })
  if (!res.ok) {
    const data = await res.json().catch(() => ({}))
    throw new Error(data.detail || "Error cargando directorio")
  }
  const data = await res.json()
  return data.personas || []
}

export default function DirectorioPage() {
  const {
    data: personas = [],
    error,
    isLoading,
  } = useSWR("directorio", fetchDirectorio, { keepPreviousData: true })

  const [busqueda, setBusqueda] = useState("")
  const [departamentoFiltro, setDepartamentoFiltro] = useState<string>("")

  const departamentos = useMemo(() => {
    const set = new Set<string>()
    personas.forEach((p) => {
      if (p.departamento) set.add(p.departamento)
    })
    return Array.from(set).sort()
  }, [personas])

  const filtradas = useMemo(() => {
    const q = busqueda.toLowerCase().trim()
    return personas.filter((p) => {
      if (departamentoFiltro && p.departamento !== departamentoFiltro) {
        return false
      }
      if (!q) return true
      return (
        p.full_name.toLowerCase().includes(q) ||
        p.usuario.toLowerCase().includes(q) ||
        (p.correo ?? "").toLowerCase().includes(q) ||
        (p.cargo ?? "").toLowerCase().includes(q) ||
        (p.departamento ?? "").toLowerCase().includes(q) ||
        (p.anexo ?? "").toLowerCase().includes(q)
      )
    })
  }, [personas, busqueda, departamentoFiltro])

  return (
    <div className="space-y-6 p-6">
      <div>
        <h1 className="text-2xl font-semibold">Directorio</h1>
        <p className="text-sm text-muted-foreground">
          Busca contactos internos por nombre, área, anexo o correo
        </p>
      </div>

      <div className="flex flex-col gap-3 sm:flex-row">
        <div className="relative flex-1">
          <MagnifyingGlassIcon className="absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            placeholder="Buscar por nombre, usuario, correo, anexo..."
            value={busqueda}
            onChange={(e) => setBusqueda(e.target.value)}
            className="pl-9"
          />
        </div>

        {departamentos.length > 0 && (
          <select
            value={departamentoFiltro}
            onChange={(e) => setDepartamentoFiltro(e.target.value)}
            className="rounded-md border bg-background px-3 py-2 text-sm"
          >
            <option value="">Todos los departamentos</option>
            {departamentos.map((d) => (
              <option key={d} value={d}>
                {d}
              </option>
            ))}
          </select>
        )}
      </div>

      {error && (
        <div className="rounded border border-destructive/50 bg-destructive/10 p-3 text-sm text-destructive">
          {error.message}
        </div>
      )}

      {isLoading ? (
        <ChildrenLoader />
      ) : filtradas.length === 0 ? (
        <div className="py-12 text-center text-muted-foreground">
          {busqueda
            ? `No se encontraron contactos para "${busqueda}"`
            : "No hay contactos disponibles"}
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {filtradas.map((p) => (
            <div
              key={p.usuario}
              className="space-y-3 rounded-lg border p-4 transition-colors hover:border-primary/40"
            >
              <div className="flex items-start gap-3">
                <div className="flex size-10 shrink-0 items-center justify-center rounded-full bg-muted text-sm font-semibold">
                  {p.full_name
                    .split(" ")
                    .filter(Boolean)
                    .map((n) => n[0])
                    .slice(0, 2)
                    .join("")
                    .toUpperCase()}
                </div>
                <div className="min-w-0 flex-1">
                  <p className="truncate font-medium">{p.full_name}</p>
                  <p className="truncate text-xs text-muted-foreground">
                    {p.cargo || `@${p.usuario}`}
                  </p>
                </div>
              </div>

              <div className="space-y-1.5 text-sm">
                {p.departamento && (
                  <div className="flex items-center gap-2 text-muted-foreground">
                    <BuildingsIcon className="size-4 shrink-0" />
                    <span className="truncate">{p.departamento}</span>
                  </div>
                )}

                {p.anexo && (
                  <div className="flex items-center gap-2 text-muted-foreground">
                    <PhoneIcon className="size-4 shrink-0" />
                    <a
                      href={`tel:${p.anexo}`}
                      className="truncate hover:text-foreground hover:underline"
                    >
                      {p.anexo}
                    </a>
                  </div>
                )}

                {p.telefono && (
                  <div className="flex items-center gap-2 text-muted-foreground">
                    <DeviceMobileIcon className="size-4 shrink-0" />
                    <a
                      href={`tel:${p.telefono}`}
                      className="truncate hover:text-foreground hover:underline"
                    >
                      {p.telefono}
                    </a>
                  </div>
                )}

                {p.correo && (
                  <div className="flex items-center gap-2 text-muted-foreground">
                    <EnvelopeSimpleIcon className="size-4 shrink-0" />
                    <a
                      href={`mailto:${p.correo}`}
                      className="truncate hover:text-foreground hover:underline"
                    >
                      {p.correo}
                    </a>
                  </div>
                )}
              </div>
            </div>
          ))}
        </div>
      )}

      <p className="text-xs text-muted-foreground">
        Mostrando {filtradas.length} de {personas.length} contactos
      </p>
    </div>
  )
}
