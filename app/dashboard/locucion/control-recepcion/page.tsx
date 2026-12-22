"use client"
import { CheckCircle, WarningCircle, Users } from "@phosphor-icons/react"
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
  } = useTurnoActual()
  const { data, error, isLoading, mutate } = useControlRecepcion(
    actual?.turno?.id
  )
  if (cargandoTurno || isLoading)
    return <ChildrenLoader title="control de recepción" />
  const personas = data?.participantes ?? []
  const completos = personas.filter((p) => p.completada).length
  const porcentaje = personas.length
    ? Math.round((completos / personas.length) * 100)
    : 0
  return (
    <main className="space-y-5 p-4 sm:p-6">
      <header>
        <h1 className="text-2xl font-semibold">Control de recepción</h1>
        <p className="text-sm text-muted-foreground">
          Supervisión de las confirmaciones individuales del turno actual.
        </p>
      </header>
      {errorActual ? (
        <div className="space-y-3 rounded-lg border p-4">
          <p role="alert">{errorActual.message}</p>
          <Button onClick={() => recargarTurno()}>Reintentar</Button>
        </div>
      ) : !actual?.turno ? (
        <p className="rounded-xl border bg-card p-6 text-sm text-muted-foreground">
          El turno todavía no ha sido iniciado.
        </p>
      ) : error && !data ? (
        <div className="space-y-3 rounded-lg border p-4">
          <p role="alert">{error.message}</p>
          <Button onClick={() => mutate()}>Reintentar</Button>
        </div>
      ) : (
        data && (
          <>
            <section className="flex flex-wrap items-center justify-between gap-3 rounded-xl border bg-card p-4">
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
              <Badge variant="outline">
                {personas.filter((p) => p.activo).length} operadores activos
              </Badge>
            </section>
            <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
              {[
                {
                  nombre: "Participantes",
                  valor: personas.length,
                  icono: Users,
                  tono: "",
                },
                {
                  nombre: "Recepción completada",
                  valor: completos,
                  icono: CheckCircle,
                  tono: "text-emerald-600 dark:text-emerald-400",
                },
                {
                  nombre: "Recepción pendiente",
                  valor: personas.length - completos,
                  icono: WarningCircle,
                  tono: "text-amber-600 dark:text-amber-400",
                },
                {
                  nombre: "Cumplimiento",
                  valor: `${porcentaje}%`,
                  icono: CheckCircle,
                  tono: "",
                },
              ].map((c) => (
                <div className="rounded-xl border bg-card p-4" key={c.nombre}>
                  <div className="flex items-center justify-between gap-2 text-xs text-muted-foreground">
                    {c.nombre}
                    <c.icono className="size-4 shrink-0" />
                  </div>
                  <p
                    className={`mt-2 text-2xl font-semibold tabular-nums ${c.tono}`}
                  >
                    {c.valor}
                  </p>
                </div>
              ))}
            </div>
            {error && (
              <p role="alert" className="text-sm text-amber-600">
                Se perdió la conexión. Mostrando los últimos datos disponibles.
              </p>
            )}
            <TablaRecepcion personas={personas} />
          </>
        )
      )}
    </main>
  )
}
