"use client"
import Link from "next/link"
import { useParams } from "next/navigation"
import { useState } from "react"
import {
  ArrowLeft,
  CheckCircle,
  Users,
  Clock,
  Note,
  WarningCircle,
} from "@phosphor-icons/react"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { ChildrenLoader } from "@/components/children-loader"
import { useDetalleTurno } from "../../libro-novedades/hooks/use-entregas"
import { ESTADOS_TURNO } from "../../libro-novedades/entrega-types"
import { dia, hora } from "../../libro-novedades/turnos-types"
import BitacoraTurno from "../../libro-novedades/components/bitacora-turno"
import TablaRecepcion from "../../libro-novedades/components/tabla-recepcion"
import ResumenEntrega from "../../libro-novedades/components/resumen-entrega"
import FinalizarTurnoDialog from "../../libro-novedades/components/finalizar-turno-dialog"

export default function Page() {
  const { turnoId } = useParams<{ turnoId: string }>()
  const id = /^[1-9]\d*$/.test(turnoId) ? Number(turnoId) : undefined
  const { data, error, isLoading, mutate } = useDetalleTurno(id)
  const [regularizar, setRegularizar] = useState(false)
  if (isLoading) return <ChildrenLoader title="detalle del turno" />
  if (!data)
    return (
      <div className="space-y-3 p-6">
        <Button
          variant="ghost"
          nativeButton={false}
          render={<Link href="/dashboard/locucion/historial-turnos" />}
        >
          <ArrowLeft /> Volver
        </Button>
        <p role="alert">{error?.message ?? "Turno no encontrado"}</p>
        <Button onClick={() => mutate()}>Reintentar</Button>
      </div>
    )
  const { turno, entrega, resumen, recepcion, recibidas, traspasadas } = data
  return (
    <main className="space-y-5 p-4 sm:p-6">
      <Button
        variant="ghost"
        nativeButton={false}
        render={<Link href="/dashboard/locucion/historial-turnos" />}
      >
        <ArrowLeft /> Volver al historial
      </Button>
      <header className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold">
            Turno {turno.nombre.toLowerCase()}
          </h1>
          <p className="text-sm text-muted-foreground">
            {dia(turno.fecha_operacional)} · Historial operacional
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Badge
            variant="outline"
            className={
              turno.estado === "PENDIENTE_CIERRE"
                ? "text-amber-600"
                : turno.estado === "FINALIZADO"
                  ? "text-emerald-600"
                  : ""
            }
          >
            {ESTADOS_TURNO[turno.estado]}
          </Badge>
          {data.puede_regularizar && (
            <Button onClick={() => setRegularizar(true)} disabled={!!error}>
              <CheckCircle /> Regularizar cierre
            </Button>
          )}
        </div>
      </header>
      <section className="space-y-3 rounded-xl border bg-card p-5">
        <h2 className="flex items-center gap-2 font-semibold">
          <Clock /> Horarios y responsables
        </h2>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <div>
            <p className="text-xs text-muted-foreground">Inicio programado</p>
            <p className="text-sm font-medium">
              {dia(turno.inicio_programado)} · {hora(turno.inicio_programado)}
            </p>
          </div>
          <div>
            <p className="text-xs text-muted-foreground">Término programado</p>
            <p className="text-sm font-medium">
              {dia(turno.termino_programado)} · {hora(turno.termino_programado)}
            </p>
          </div>
          <div>
            <p className="text-xs text-muted-foreground">Apertura real</p>
            <p className="text-sm font-medium">
              {dia(turno.inicio_real)} · {hora(turno.inicio_real)}
            </p>
            <p className="text-xs text-muted-foreground">
              {turno.iniciado_por_nombre}
            </p>
            <p className="text-xs text-muted-foreground">
              Encargado · {turno.encargado_nombre}
            </p>
          </div>
          <div>
            <p className="text-xs text-muted-foreground">Cierre real</p>
            <p className="text-sm font-medium">
              {turno.termino_real
                ? `${dia(turno.termino_real)} · ${hora(turno.termino_real)}`
                : "Pendiente"}
            </p>
            <p className="text-xs text-muted-foreground">
              {turno.finalizado_por_nombre ?? ""}
            </p>
          </div>
          {entrega && (
            <div>
              <p className="text-xs text-muted-foreground">Tipo de entrega</p>
              <p className="text-sm font-medium">
                {entrega.tipo === "REGULARIZACION"
                  ? "Regularización"
                  : "Cierre normal"}
              </p>
            </div>
          )}
          {entrega && (
            <div>
              <p className="text-xs text-muted-foreground">Corte operacional</p>
              <p className="text-sm font-medium">
                {dia(entrega.corte_operacional)} ·{" "}
                {hora(entrega.corte_operacional)}
              </p>
            </div>
          )}
        </div>
      </section>
      <section className="space-y-4 rounded-xl border bg-card p-5">
        <h2 className="flex items-center gap-2 font-semibold">
          <Note /> {entrega ? "Resumen de entrega" : "Resumen del turno"}
        </h2>
        {entrega?.nota && (
          <div className="space-y-1 rounded-lg border bg-muted/20 p-3">
            <p className="text-sm font-medium">Nota de entrega</p>
            <p className="text-sm break-words whitespace-pre-wrap">
              {entrega.nota}
            </p>
            <p className="text-xs text-muted-foreground">
              {entrega.autor} · {dia(entrega.created_at)}{" "}
              {hora(entrega.created_at)}
            </p>
          </div>
        )}
        {!entrega && turno.estado === "PENDIENTE_CIERRE" && (
          <p className="flex items-center gap-2 text-sm text-amber-600">
            <WarningCircle /> Este turno espera regularización.
          </p>
        )}
        <ResumenEntrega resumen={resumen} />
      </section>
      <section className="space-y-3 rounded-xl border bg-card p-5">
        <h2 className="flex items-center gap-2 font-semibold">
          <Users /> Participantes y recepción
        </h2>
        {recepcion.length ? (
          <TablaRecepcion personas={recepcion} />
        ) : (
          <div className="grid gap-2 sm:grid-cols-2">
            {resumen.participantes.map((p) => (
              <div
                key={p.usuario_id}
                className="flex justify-between gap-2 rounded-lg border p-3"
              >
                <span className="text-sm font-medium">{p.nombre}</span>
                <Badge variant="outline">
                  {p.recepcion.confirmadas}/{p.recepcion.total}
                </Badge>
              </div>
            ))}
            {!resumen.participantes.length && (
              <p className="text-sm text-muted-foreground">
                Sin participantes.
              </p>
            )}
          </div>
        )}
      </section>
      <section className="space-y-4 rounded-xl border bg-card p-5">
        <h2 className="font-semibold">Continuidad operacional</h2>
        <div className="grid gap-4 lg:grid-cols-2">
          <div className="space-y-2">
            <h3 className="text-sm font-medium">
              Novedades recibidas ({recibidas.length})
            </h3>
            <ul className="divide-y rounded-lg border">
              {recibidas.map((n) => (
                <li className="p-3 text-sm" key={n.novedad_id}>
                  <p>{n.asunto}</p>
                  <p className="text-xs text-muted-foreground">
                    Versión recibida {n.version_requerida}
                  </p>
                </li>
              ))}
              {!recibidas.length && (
                <li className="p-3 text-sm text-muted-foreground">
                  Sin traspasos recibidos.
                </li>
              )}
            </ul>
          </div>
          <div className="space-y-2">
            <h3 className="text-sm font-medium">
              Traspasos posteriores ({traspasadas.length})
            </h3>
            <ul className="divide-y rounded-lg border">
              {traspasadas.map((n) => (
                <li
                  className="p-3 text-sm"
                  key={`${n.novedad_id}-${n.turno_receptor_id}`}
                >
                  <p>{n.asunto}</p>
                  <Link
                    href={`/dashboard/locucion/historial-turnos/${n.turno_receptor_id}`}
                    className="text-xs text-muted-foreground hover:underline"
                  >
                    Turno {n.nombre} · {dia(n.fecha_operacional)} · v
                    {n.version_requerida}
                  </Link>
                </li>
              ))}
              {!traspasadas.length && (
                <li className="p-3 text-sm text-muted-foreground">
                  Todavía no hay traspasos posteriores.
                </li>
              )}
            </ul>
          </div>
        </div>
      </section>
      <BitacoraTurno
        turno={turno}
        puedeEjecutar={false}
        puedeSeguirAnteriores={false}
        recepcionPendiente={false}
        historico
      />
      {regularizar && (
        <FinalizarTurnoDialog
          turnoId={turno.id}
          cerrar={() => setRegularizar(false)}
          onSaved={mutate}
        />
      )}
    </main>
  )
}
