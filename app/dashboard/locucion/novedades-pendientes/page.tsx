"use client"
import Link from "next/link"
import { useState } from "react"
import { MagnifyingGlass, CaretLeft, CaretRight } from "@phosphor-icons/react"
import { Input } from "@/components/ui/input"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Label } from "@/components/ui/label"
import {
  Select,
  SelectTrigger,
  SelectValue,
  SelectContent,
  SelectItem,
} from "@/components/ui/select"
import { ChildrenLoader } from "@/components/children-loader"
import { useUser } from "@/components/user-provider"
import {
  useCategorias,
  usePendientes,
} from "../libro-novedades/hooks/use-novedades"
import { useTurnoActual } from "../libro-novedades/hooks/use-turno-actual"
import {
  ESTADOS,
  PRIORIDADES,
  type Novedad,
} from "../libro-novedades/novedades-types"
import NovedadCard from "../libro-novedades/components/novedad-card"
import SeguimientoDialog from "../libro-novedades/components/seguimiento-dialog"

const inicial = {
  q: "",
  categoria: "",
  prioridad: "",
  estado: "",
  convenio: "",
  operador: "",
  movil: "",
  desde: "",
  hasta: "",
}
const LIMIT = 25

export default function Page() {
  const { user, hasPermiso } = useUser()
  const { data: turno, error: errorTurno } = useTurnoActual()
  const { data: categorias } = useCategorias()
  const [filtros, setFiltros] = useState(inicial)
  const [pagina, setPagina] = useState(0)
  const [seguimiento, setSeguimiento] = useState<{
    novedad: Novedad
    turnoId: number
  } | null>(null)
  const params = new URLSearchParams({
    limit: String(LIMIT),
    offset: String(pagina * LIMIT),
  })
  for (const [k, v] of Object.entries(filtros)) if (v) params.set(k, v)
  const { data, error, isLoading, mutate } = usePendientes(params.toString())
  const recepcionPendiente = turno?.recepcion?.completada !== true
  const puedeSeguir =
    hasPermiso("locucion.novedades-pendientes", "EJECUTAR") &&
    hasPermiso("locucion.libro-novedades", "EJECUTAR") &&
    !errorTurno &&
    !error &&
    turno?.turno?.estado === "EN_CURSO" &&
    turno.participantes.some((p) => p.usuario_id === user?.id && p.activo)
  function cambiar(key: keyof typeof inicial, valor: string) {
    setFiltros((f) => ({ ...f, [key]: valor }))
    setPagina(0)
  }
  return (
    <main className="space-y-5 p-4 sm:p-6">
      <header className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold">Novedades pendientes</h1>
          <p className="text-sm text-muted-foreground">
            Seguimiento de incidentes abiertos de todos los turnos.
          </p>
        </div>
        <Badge variant="outline">{data?.total ?? 0} pendientes</Badge>
      </header>
      {puedeSeguir && recepcionPendiente && (
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-amber-500/30 bg-amber-500/10 p-3 text-sm">
          <span>
            Tienes lecturas pendientes. Los seguimientos críticos están
            disponibles.
          </span>
          <Button
            variant="outline"
            size="sm"
            nativeButton={false}
            render={
              <Link href="/dashboard/locucion/libro-novedades#recepcion" />
            }
          >
            Revisar recepción
          </Button>
        </div>
      )}
      <section className="space-y-4 rounded-xl border bg-card p-4">
        <div className="relative">
          <MagnifyingGlass className="absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            className="pl-9"
            value={filtros.q}
            onChange={(e) => cambiar("q", e.target.value)}
            placeholder="Buscar asunto, descripción o reserva…"
            aria-label="Buscar novedades"
          />
        </div>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {(
            [
              {
                key: "categoria",
                label: "Categoría",
                opciones: (categorias ?? []).map((c) => [
                  String(c.id),
                  c.nombre,
                ]),
              },
              {
                key: "estado",
                label: "Estado",
                opciones: Object.entries(ESTADOS).filter(
                  ([k]) => k !== "RESUELTA"
                ),
              },
              {
                key: "prioridad",
                label: "Prioridad",
                opciones: Object.entries(PRIORIDADES),
              },
            ] as const
          ).map((c) => (
            <div key={c.key} className="space-y-1">
              <Label>{c.label}</Label>
              <Select
                value={filtros[c.key] || "todos"}
                onValueChange={(v) =>
                  cambiar(c.key, v === "todos" ? "" : (v ?? ""))
                }
              >
                <SelectTrigger className="w-full" aria-label={c.label}>
                  <SelectValue>
                    {c.opciones.find(([k]) => k === filtros[c.key])?.[1] ??
                      "Todos"}
                  </SelectValue>
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="todos">Todos</SelectItem>
                  {c.opciones.map(([k, v]) => (
                    <SelectItem key={k} value={k}>
                      {v}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          ))}
          {(
            [
              { key: "convenio", label: "Convenio" },
              { key: "operador", label: "Operador" },
              { key: "movil", label: "Móvil" },
              { key: "desde", label: "Fecha desde" },
              { key: "hasta", label: "Fecha hasta" },
            ] as const
          ).map((c) => (
            <div className="space-y-1" key={c.key}>
              <Label htmlFor={c.key}>{c.label}</Label>
              <Input
                id={c.key}
                type={c.key === "desde" || c.key === "hasta" ? "date" : "text"}
                value={filtros[c.key]}
                onChange={(e) => cambiar(c.key, e.target.value)}
              />
            </div>
          ))}
          <div className="flex items-end">
            <Button
              variant="outline"
              onClick={() => {
                setFiltros(inicial)
                setPagina(0)
              }}
            >
              Limpiar filtros
            </Button>
          </div>
        </div>
      </section>
      {isLoading ? (
        <ChildrenLoader title="novedades pendientes" />
      ) : error ? (
        <div className="space-y-2 rounded-lg border p-4">
          <p role="alert">{error.message}</p>
          <Button variant="outline" onClick={() => mutate()}>
            Reintentar
          </Button>
        </div>
      ) : (
        <div className="space-y-3">
          {!data?.novedades.length && (
            <p className="rounded-xl border p-6 text-center text-sm text-muted-foreground">
              No existen novedades pendientes para estos filtros.
            </p>
          )}
          {data?.novedades.map((n) => (
            <NovedadCard
              compacto
              ahora={data.ahora}
              key={n.id}
              novedad={n}
              onSeguimiento={
                puedeSeguir &&
                (!recepcionPendiente || n.prioridad === "CRITICA") &&
                turno?.turno
                  ? () =>
                      setSeguimiento({ novedad: n, turnoId: turno.turno!.id })
                  : undefined
              }
            />
          ))}
          <div className="flex items-center justify-between text-sm text-muted-foreground">
            <span>
              {data?.total ? pagina * LIMIT + 1 : 0}–
              {Math.min((pagina + 1) * LIMIT, data?.total ?? 0)} de{" "}
              {data?.total ?? 0}
            </span>
            <div className="flex gap-2">
              <Button
                variant="outline"
                size="icon-sm"
                aria-label="Anterior"
                disabled={pagina === 0}
                onClick={() => setPagina((p) => p - 1)}
              >
                <CaretLeft />
              </Button>
              <Button
                variant="outline"
                size="icon-sm"
                aria-label="Siguiente"
                disabled={(pagina + 1) * LIMIT >= (data?.total ?? 0)}
                onClick={() => setPagina((p) => p + 1)}
              >
                <CaretRight />
              </Button>
            </div>
          </div>
        </div>
      )}
      {seguimiento && (
        <SeguimientoDialog
          novedad={seguimiento.novedad}
          turnoId={seguimiento.turnoId}
          recepcionPendiente={recepcionPendiente}
          vigente={!!puedeSeguir && turno?.turno?.id === seguimiento.turnoId}
          cerrar={() => setSeguimiento(null)}
          onSaved={mutate}
        />
      )}
    </main>
  )
}
