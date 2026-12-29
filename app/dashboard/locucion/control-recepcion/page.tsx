"use client"
import { useState } from "react"
import Link from "next/link"
import {
  CheckCircle,
  WarningCircle,
  Users,
  BookOpen,
  ArrowClockwise,
  MagnifyingGlass,
  Clock,
} from "@phosphor-icons/react"
import { Input } from "@/components/ui/input"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { ChildrenLoader } from "@/components/children-loader"
import { useTurnoActual } from "../libro-novedades/hooks/use-turno-actual"
import { useControlRecepcion } from "../libro-novedades/hooks/use-recepcion"
import { dia, hora } from "../libro-novedades/turnos-types"
import TablaRecepcion from "../libro-novedades/components/tabla-recepcion"

export default function Page() {
  const {
    data: actual,
    error: errorActual,
    isLoading: cargandoTurno,
    mutate: recargarTurno,
    isValidating: validandoTurno,
  } = useTurnoActual()
  const { data, error, isLoading, isValidating, mutate } = useControlRecepcion(
    actual?.turno?.id
  )
  const [busqueda, setBusqueda] = useState("")
  const [filtro, setFiltro] = useState<"todos" | "pendientes" | "completados">(
    "todos"
  )
  if (cargandoTurno || isLoading)
    return <ChildrenLoader title="control de recepción" />
  const personas = data?.participantes ?? []
  const completos = personas.filter((p) => p.completada).length
  const porcentaje = personas.length
    ? Math.round((completos / personas.length) * 100)
    : 0
  const pendientes = personas.length - completos
  const lecturas = personas.reduce((total, p) => total + p.total, 0)
  const confirmadas = personas.reduce((total, p) => total + p.confirmadas, 0)
  const visibles = personas.filter(
    (p) =>
      p.nombre
        .toLocaleLowerCase("es-CL")
        .includes(busqueda.trim().toLocaleLowerCase("es-CL")) &&
      (filtro === "todos" ||
        (filtro === "completados" ? p.completada : !p.completada))
  )
  return (
    <main className="space-y-5 p-4 sm:p-6">
      <header className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold">Control de recepción</h1>
          <p className="text-sm text-muted-foreground">
            Comprueba qué compañeros han leído las novedades recibidas durante
            el turno.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button
            variant="outline"
            size="sm"
            onClick={() => Promise.allSettled([recargarTurno(), mutate()])}
            disabled={validandoTurno || isValidating}
          >
            <ArrowClockwise
              className={validandoTurno || isValidating ? "animate-spin" : ""}
            />{" "}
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
      {errorActual ? (
        <div className="space-y-3 rounded-lg border p-4">
          <p role="alert">{errorActual.message}</p>
          <Button onClick={() => recargarTurno()}>Reintentar</Button>
        </div>
      ) : !actual?.turno ? (
        <div className="flex flex-col items-center gap-3 rounded-xl border bg-card p-8 text-center">
          <Clock className="size-9 text-muted-foreground" />
          <h2 className="font-semibold">
            El turno todavía no ha sido iniciado
          </h2>
          <p className="text-sm text-muted-foreground">
            Cuando comience el turno podrás consultar el progreso de lectura de
            los participantes.
          </p>
          <Button
            variant="outline"
            nativeButton={false}
            render={<Link href="/dashboard/locucion/libro-novedades" />}
          >
            Ir al libro de novedades
          </Button>
        </div>
      ) : error && !data ? (
        <div className="space-y-3 rounded-lg border p-4">
          <p role="alert">{error.message}</p>
          <Button onClick={() => mutate()}>Reintentar</Button>
        </div>
      ) : (
        data && (
          <>
            <section className="space-y-4 rounded-xl border bg-card p-4 sm:p-5">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-3">
                  <div className="grid size-11 shrink-0 place-items-center rounded-xl bg-primary/10 text-primary">
                    <BookOpen className="size-6" />
                  </div>
                  <div>
                    <h2 className="font-semibold">
                      Turno {data.turno.nombre.toLowerCase()}
                    </h2>
                    <p className="text-sm text-muted-foreground">
                      {dia(data.turno.fecha_operacional)} ·{" "}
                      {hora(data.turno.inicio_programado)}–
                      {hora(data.turno.termino_programado)}
                    </p>
                  </div>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  {data.turno.estado === "FINALIZADO" && (
                    <Badge variant="outline">Turno finalizado</Badge>
                  )}
                  <Badge variant="outline">
                    {personas.filter((p) => p.activo).length} operadores activos
                  </Badge>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
                {(
                  [
                    {
                      nombre: "Participantes",
                      valor: personas.length,
                      icono: Users,
                      tono: "",
                      filtro: "todos",
                    },
                    {
                      nombre: "Operadores al día",
                      valor: completos,
                      icono: CheckCircle,
                      tono: "text-emerald-600 dark:text-emerald-400",
                      filtro: "completados",
                    },
                    {
                      nombre: "Operadores con pendientes",
                      valor: pendientes,
                      icono: WarningCircle,
                      tono: "text-amber-600 dark:text-amber-400",
                      filtro: "pendientes",
                    },
                  ] as const
                ).map((c) => (
                  <button
                    type="button"
                    key={c.nombre}
                    aria-pressed={filtro === c.filtro}
                    onClick={() => setFiltro(c.filtro)}
                    className={`rounded-xl border p-3 text-left transition-colors hover:bg-muted/40 focus-visible:ring-2 focus-visible:ring-ring ${filtro === c.filtro ? "border-primary/50 bg-primary/5" : ""}`}
                  >
                    <span className="flex items-start justify-between gap-2 text-xs text-muted-foreground">
                      {c.nombre}
                      <c.icono className={`size-4 shrink-0 ${c.tono}`} />
                    </span>
                    <span
                      className={`mt-2 block text-2xl font-semibold tabular-nums ${c.tono}`}
                    >
                      {c.valor}
                    </span>
                  </button>
                ))}
              </div>
              <div className="space-y-2 rounded-lg border bg-muted/20 p-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h3 className="font-medium">
                    Progreso de recepción del equipo
                  </h3>
                  <span className="text-lg font-semibold text-emerald-600 tabular-nums dark:text-emerald-400">
                    {porcentaje}%
                  </span>
                </div>
                <div
                  role="progressbar"
                  aria-label="Participantes con recepción completada"
                  aria-valuemin={0}
                  aria-valuemax={100}
                  aria-valuenow={porcentaje}
                  className="h-2 overflow-hidden rounded-full bg-muted"
                >
                  <div
                    className="h-full rounded-full bg-emerald-500 transition-[width]"
                    style={{ width: `${porcentaje}%` }}
                  />
                </div>
                <div className="flex flex-wrap justify-between gap-2 text-xs text-muted-foreground">
                  <span>
                    {completos} de {personas.length} participantes completaron
                    su recepción
                  </span>
                  <span>
                    {confirmadas} de {lecturas} lecturas confirmadas
                  </span>
                </div>
              </div>
              {personas.length > 0 && (
                <div
                  className={`flex items-start gap-3 rounded-lg border p-3 text-sm ${pendientes ? "border-amber-500/30 bg-amber-500/10" : "border-emerald-500/30 bg-emerald-500/5"}`}
                >
                  {pendientes ? (
                    <WarningCircle className="size-5 shrink-0 text-amber-600 dark:text-amber-400" />
                  ) : (
                    <CheckCircle className="size-5 shrink-0 text-emerald-600 dark:text-emerald-400" />
                  )}
                  <div>
                    <p className="font-medium">
                      {pendientes
                        ? `${pendientes} ${pendientes === 1 ? "participante aún debe confirmar lecturas" : "participantes aún deben confirmar lecturas"}`
                        : "Todo el equipo completó su recepción"}
                    </p>
                    <p className="mt-1 text-xs text-muted-foreground">
                      Cada operador confirma sus propias lecturas desde el libro
                      de novedades.
                    </p>
                  </div>
                </div>
              )}
            </section>
            {error && (
              <p role="alert" className="text-sm text-amber-600">
                Se perdió la conexión. Mostrando los últimos datos disponibles.
              </p>
            )}
            <section className="space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h2 className="font-semibold">Recepción por operador</h2>
                  <p className="text-sm text-muted-foreground">
                    Abre el detalle de un operador para revisar sus lecturas.
                  </p>
                </div>
                <div className="relative w-full sm:w-72">
                  <MagnifyingGlass className="absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
                  <Input
                    className="pl-9"
                    placeholder="Buscar operador…"
                    aria-label="Buscar operador"
                    value={busqueda}
                    onChange={(e) => setBusqueda(e.target.value)}
                  />
                </div>
              </div>
              <div
                className="flex flex-wrap items-center gap-2"
                role="group"
                aria-label="Filtrar operadores por recepción"
              >
                {(
                  [
                    ["todos", "Todos"],
                    ["pendientes", "Pendientes"],
                    ["completados", "Completados"],
                  ] as const
                ).map(([valor, label]) => (
                  <Button
                    key={valor}
                    size="sm"
                    variant={filtro === valor ? "secondary" : "outline"}
                    aria-pressed={filtro === valor}
                    onClick={() => setFiltro(valor)}
                  >
                    {label}
                  </Button>
                ))}
                <span className="ml-auto text-xs text-muted-foreground">
                  {visibles.length} de {personas.length} participantes
                </span>
              </div>
              {personas.length > 0 && visibles.length === 0 ? (
                <div className="space-y-2 rounded-xl border bg-card p-6 text-center text-sm text-muted-foreground">
                  <p>No hay operadores que coincidan con estos filtros.</p>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => {
                      setBusqueda("")
                      setFiltro("todos")
                    }}
                  >
                    Limpiar filtros
                  </Button>
                </div>
              ) : (
                <TablaRecepcion key={data.turno.id} personas={visibles} />
              )}
            </section>
          </>
        )
      )}
    </main>
  )
}
