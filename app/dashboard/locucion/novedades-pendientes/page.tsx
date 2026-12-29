"use client"
import Link from "next/link"
import { useState } from "react"
import {
  MagnifyingGlass,
  CaretLeft,
  CaretRight,
  CaretDown,
  WarningCircle,
  CheckCircle,
  Clock,
  SlidersHorizontal,
  ArrowClockwise,
  ListChecks,
  X,
} from "@phosphor-icons/react"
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
import { PRIORIDADES, type Novedad } from "../libro-novedades/novedades-types"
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
  const { data, error, isLoading, isValidating, mutate } = usePendientes(
    params.toString()
  )
  const recepcionPendiente = turno?.recepcion?.completada !== true
  const puedeSeguir =
    hasPermiso("locucion.novedades-pendientes", "EJECUTAR") &&
    hasPermiso("locucion.libro-novedades", "EJECUTAR") &&
    !errorTurno &&
    !error &&
    turno?.turno?.estado === "EN_CURSO" &&
    turno.participantes.some((p) => p.usuario_id === user?.id && p.activo)
  const filtrosActivos = Object.values(filtros).filter(Boolean).length
  const avanzadosActivos = [
    filtros.categoria,
    filtros.convenio,
    filtros.operador,
    filtros.movil,
    filtros.desde,
    filtros.hasta,
  ].filter(Boolean).length
  const tienePermisoSeguimiento =
    hasPermiso("locucion.novedades-pendientes", "EJECUTAR") &&
    hasPermiso("locucion.libro-novedades", "EJECUTAR")
  function limpiarFiltros() {
    setFiltros(inicial)
    setPagina(0)
  }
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
        <div className="flex flex-wrap items-center gap-2">
          <Button
            variant="outline"
            size="sm"
            onClick={() => mutate()}
            disabled={isValidating}
          >
            <ArrowClockwise className={isValidating ? "animate-spin" : ""} />{" "}
            Actualizar
          </Button>
          <Button
            variant="outline"
            size="sm"
            nativeButton={false}
            render={<Link href="/dashboard/locucion/libro-novedades" />}
          >
            Ir al libro de novedades
          </Button>
        </div>
      </header>
      {puedeSeguir && recepcionPendiente ? (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-amber-500/30 bg-amber-500/10 p-4 text-sm">
          <div className="flex items-start gap-3">
            <WarningCircle className="size-5 shrink-0 text-amber-600 dark:text-amber-400" />
            <div>
              <p className="font-semibold">Tienes lecturas pendientes</p>
              <p className="mt-1 text-muted-foreground">
                Confirma las novedades recibidas para continuar con los
                seguimientos habituales. Los críticos están disponibles.
              </p>
            </div>
          </div>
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
      ) : tienePermisoSeguimiento &&
        turno &&
        !errorTurno &&
        !error &&
        !puedeSeguir ? (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border bg-muted/30 p-4 text-sm">
          <div className="flex items-start gap-3">
            <Clock className="size-5 shrink-0 text-muted-foreground" />
            <div>
              <p className="font-medium">
                Debes participar en el turno vigente para comentar o actualizar
              </p>
              <p className="mt-1 text-muted-foreground">
                Puedes consultar las novedades abiertas mientras tanto.
              </p>
            </div>
          </div>
          <Button
            variant="outline"
            size="sm"
            nativeButton={false}
            render={<Link href="/dashboard/locucion/libro-novedades" />}
          >
            Gestionar mi turno
          </Button>
        </div>
      ) : null}
      <section className="space-y-4 rounded-xl border bg-card p-4 sm:p-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-3">
            <div className="grid size-10 shrink-0 place-items-center rounded-lg bg-primary/10 text-primary">
              <ListChecks className="size-5" />
            </div>
            <div>
              <p className="text-sm text-muted-foreground">
                {filtrosActivos
                  ? "Novedades que coinciden con los filtros"
                  : "Novedades abiertas de todos los turnos"}
              </p>
              <p className="text-2xl font-semibold tabular-nums">
                {isLoading || error || !data ? "—" : data.total}
              </p>
            </div>
          </div>
          {filtrosActivos > 0 && (
            <Button variant="ghost" size="sm" onClick={limpiarFiltros}>
              <X /> Limpiar filtros
            </Button>
          )}
        </div>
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
        <div className="grid gap-4 lg:grid-cols-2">
          <div className="space-y-2">
            <Label>Estado</Label>
            <div
              role="group"
              aria-label="Filtrar por estado"
              className="flex flex-wrap gap-2"
            >
              {[
                ["", "Todas"],
                ["PENDIENTE", "Pendientes"],
                ["EN_GESTION", "En gestión"],
              ].map(([valor, label]) => (
                <Button
                  key={valor}
                  size="sm"
                  variant={filtros.estado === valor ? "secondary" : "outline"}
                  aria-pressed={filtros.estado === valor}
                  className={
                    filtros.estado === valor ? "ring-1 ring-primary/40" : ""
                  }
                  onClick={() => cambiar("estado", valor)}
                >
                  {label}
                </Button>
              ))}
            </div>
          </div>
          <div className="space-y-2">
            <Label>Prioridad</Label>
            <div
              role="group"
              aria-label="Filtrar por prioridad"
              className="flex flex-wrap gap-2"
            >
              {[
                ["", "Todas"],
                ["CRITICA", "Crítica"],
                ["ALTA", "Alta"],
                ["NORMAL", "Normal"],
              ].map(([valor, label]) => (
                <Button
                  key={valor}
                  size="sm"
                  variant={
                    filtros.prioridad === valor ? "secondary" : "outline"
                  }
                  aria-pressed={filtros.prioridad === valor}
                  className={`${filtros.prioridad === valor ? "ring-1 ring-primary/40" : ""} ${valor === "CRITICA" ? "text-red-600 dark:text-red-400" : valor === "ALTA" ? "text-amber-600 dark:text-amber-400" : ""}`}
                  onClick={() => cambiar("prioridad", valor)}
                >
                  {label}
                </Button>
              ))}
            </div>
          </div>
        </div>
        <details className="group border-t pt-3">
          <summary className="flex cursor-pointer list-none items-center gap-2 text-sm font-medium [&::-webkit-details-marker]:hidden">
            <SlidersHorizontal className="size-4 text-muted-foreground" /> Más
            filtros
            {avanzadosActivos > 0 && (
              <Badge variant="secondary">{avanzadosActivos} activos</Badge>
            )}
            <CaretDown className="ml-auto size-4 transition-transform group-open:rotate-180" />
          </summary>
          <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            <div className="space-y-1">
              <Label>Categoría</Label>
              <Select
                value={filtros.categoria || "todos"}
                onValueChange={(v) =>
                  cambiar("categoria", v === "todos" ? "" : (v ?? ""))
                }
              >
                <SelectTrigger className="w-full" aria-label="Categoría">
                  <SelectValue>
                    {categorias?.find((c) => String(c.id) === filtros.categoria)
                      ?.nombre ?? "Todas"}
                  </SelectValue>
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="todos">Todas</SelectItem>
                  {categorias?.map((c) => (
                    <SelectItem key={c.id} value={String(c.id)}>
                      {c.nombre}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            {(
              [
                {
                  key: "convenio",
                  label: "Convenio",
                  placeholder: "Nombre del convenio",
                },
                {
                  key: "operador",
                  label: "Operador",
                  placeholder: "Nombre del operador",
                },
                {
                  key: "movil",
                  label: "Móvil",
                  placeholder: "Número de móvil",
                },
                { key: "desde", label: "Fecha desde", placeholder: "" },
                { key: "hasta", label: "Fecha hasta", placeholder: "" },
              ] as const
            ).map((c) => (
              <div className="space-y-1" key={c.key}>
                <Label htmlFor={c.key}>{c.label}</Label>
                <Input
                  id={c.key}
                  type={
                    c.key === "desde" || c.key === "hasta" ? "date" : "text"
                  }
                  value={filtros[c.key]}
                  placeholder={c.placeholder}
                  onChange={(e) => cambiar(c.key, e.target.value)}
                />
              </div>
            ))}
          </div>
        </details>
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
          {!data?.novedades.length ? (
            <div className="flex flex-col items-center gap-2 rounded-xl border bg-card p-8 text-center">
              {data?.total ? (
                <ListChecks className="size-9 text-muted-foreground" />
              ) : filtrosActivos ? (
                <MagnifyingGlass className="size-9 text-muted-foreground" />
              ) : (
                <CheckCircle className="size-9 text-emerald-600 dark:text-emerald-400" />
              )}
              <h2 className="font-semibold">
                {data?.total
                  ? "No quedan novedades en esta página"
                  : filtrosActivos
                    ? "No se encontraron novedades"
                    : "No hay novedades pendientes"}
              </h2>
              <p className="text-sm text-muted-foreground">
                {data?.total
                  ? "La lista se actualizó. Vuelve a la primera página para continuar."
                  : filtrosActivos
                    ? "Prueba con otros filtros o vuelve a ver todas las novedades."
                    : "No hay incidentes abiertos que requieran seguimiento."}
              </p>
              {!!data?.total && (
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setPagina(0)}
                >
                  Volver a la primera página
                </Button>
              )}
              {filtrosActivos > 0 && (
                <Button variant="outline" size="sm" onClick={limpiarFiltros}>
                  Limpiar filtros
                </Button>
              )}
            </div>
          ) : (
            <>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="font-semibold">Novedades por atender</h2>
                <span className="text-xs text-muted-foreground">
                  Ordenadas por prioridad y antigüedad
                </span>
              </div>
              {data.novedades.map((n, index) => (
                <div key={n.id} className="space-y-2">
                  {(index === 0 ||
                    data.novedades[index - 1].prioridad !== n.prioridad) && (
                    <h3 className="flex items-center gap-2 pt-2 text-sm font-medium">
                      <span
                        className={`size-2 rounded-full ${n.prioridad === "CRITICA" ? "bg-red-500" : n.prioridad === "ALTA" ? "bg-amber-500" : "bg-muted-foreground"}`}
                      />
                      Prioridad {PRIORIDADES[n.prioridad].toLowerCase()}
                    </h3>
                  )}
                  <NovedadCard
                    compacto
                    mostrarDetalle
                    destacarPrioridad
                    ahora={data.ahora}
                    novedad={n}
                    onSeguimiento={
                      puedeSeguir &&
                      (!recepcionPendiente || n.prioridad === "CRITICA") &&
                      turno?.turno
                        ? () =>
                            setSeguimiento({
                              novedad: n,
                              turnoId: turno.turno!.id,
                            })
                        : undefined
                    }
                  />
                </div>
              ))}
            </>
          )}
          <div className="flex items-center justify-between text-sm text-muted-foreground">
            <span>
              Mostrando {data?.novedades.length ? pagina * LIMIT + 1 : 0}–
              {data?.novedades.length
                ? pagina * LIMIT + data.novedades.length
                : 0}{" "}
              de {data?.total ?? 0}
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
