"use client"
import { useState } from "react"
import {
  CheckCircle,
  UserPlus,
  SignOut,
  Note,
  ChatCircle,
  Plus,
  WarningCircle,
} from "@phosphor-icons/react"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { ChildrenLoader } from "@/components/children-loader"
import { useBitacora } from "../hooks/use-novedades"
import { dia, hora, type Turno } from "../turnos-types"
import { ESTADOS, type Novedad } from "../novedades-types"
import NovedadCard from "./novedad-card"
import SeguimientoDialog from "./seguimiento-dialog"
import NuevaNovedadSheet from "./nueva-novedad-sheet"

export default function BitacoraTurno({
  turno,
  puedeEjecutar,
  puedeSeguirAnteriores,
  recepcionPendiente,
  historico = false,
}: {
  turno: Turno | null
  puedeEjecutar: boolean
  puedeSeguirAnteriores: boolean
  recepcionPendiente: boolean
  historico?: boolean
}) {
  const { data, error, isLoading, mutate } = useBitacora(turno?.id)
  const [nuevo, setNuevo] = useState<Turno | null>(null)
  const [seguimiento, setSeguimiento] = useState<{
    novedad: Novedad
    turnoId: number
  } | null>(null)
  const eventos: {
    id: string
    fecha: string
    orden: number
    icono: typeof Note
    contenido: React.ReactNode
  }[] = turno
    ? [
        {
          id: "inicio",
          fecha: turno.inicio_real,
          orden: 0,
          icono: CheckCircle,
          contenido: (
            <div>
              <p className="font-medium">Inicio del turno</p>
              <p className="text-sm text-muted-foreground">
                {turno.iniciado_por_nombre} inició el turno.
              </p>
            </div>
          ),
        },
      ]
    : []
  if (turno) {
    const entradasIniciales =
      data?.participaciones.filter((p) => p.entrada_at === turno.inicio_real) ??
      []
    if (entradasIniciales.length)
      eventos[0].contenido = (
        <div>
          <p className="font-medium">Inicio del turno</p>
          <p className="text-sm text-muted-foreground">
            {turno.iniciado_por_nombre} inició el turno.
          </p>
          <p className="mt-1 text-xs text-muted-foreground">
            {entradasIniciales.map((p) => p.nombre).join(" · ")}
          </p>
        </div>
      )
    for (const p of data?.participaciones ?? []) {
      if (p.entrada_at !== turno.inicio_real)
        eventos.push({
          id: `entrada-${p.id}`,
          fecha: p.entrada_at,
          orden: 1,
          icono: UserPlus,
          contenido: (
            <p className="text-sm">
              <span className="font-medium">{p.nombre}</span> se incorporó al
              turno.
            </p>
          ),
        })
      if (p.salida_at)
        eventos.push({
          id: `salida-${p.id}`,
          fecha: p.salida_at,
          orden: 2,
          icono: SignOut,
          contenido: (
            <p className="text-sm">
              <span className="font-medium">{p.nombre}</span>{" "}
              {p.salida_motivo === "REGULARIZACION"
                ? "· salida administrativa al término programado."
                : p.salida_motivo === "CIERRE_TURNO"
                  ? "· salida administrativa por cierre."
                  : "registró su salida."}
            </p>
          ),
        })
    }
    for (const r of data?.recepciones_completadas ?? []) {
      eventos.push({
        id: `recepcion-${r.id}`,
        fecha: r.confirmado_at,
        orden: 2,
        icono: CheckCircle,
        contenido: (
          <p className="text-sm">
            <span className="font-medium">{r.nombre}</span> completó la
            recepción de novedades.
          </p>
        ),
      })
    }
    for (const n of data?.novedades ?? []) {
      if (n.turno_origen_id === turno.id)
        eventos.push({
          id: `novedad-${n.id}`,
          fecha: n.created_at,
          orden: 3,
          icono: Note,
          contenido: (
            <NovedadCard
              novedad={n}
              sinEnlace={historico}
              onSeguimiento={
                puedeEjecutar &&
                (!recepcionPendiente || n.prioridad === "CRITICA")
                  ? () => setSeguimiento({ novedad: n, turnoId: turno.id })
                  : undefined
              }
            />
          ),
        })
      for (const s of n.seguimientos.filter((s) => s.turno_id === turno.id))
        eventos.push({
          id: `seguimiento-${s.id}`,
          fecha: s.created_at,
          orden: 4,
          icono: ChatCircle,
          contenido: (
            <div className="space-y-2 rounded-lg border bg-card p-3">
              <div className="flex flex-wrap justify-between gap-2">
                <div>
                  <p className="text-xs text-muted-foreground">
                    {s.autor} · Seguimiento
                  </p>
                  <p className="font-medium">{n.asunto}</p>
                  {n.turno_origen_id !== turno.id && (
                    <p className="text-xs text-muted-foreground">
                      Novedad del turno {n.turno_nombre}
                    </p>
                  )}
                </div>
                {s.estado_nuevo && (
                  <Badge variant="outline">{ESTADOS[s.estado_nuevo]}</Badge>
                )}
              </div>
              <p className="text-sm break-words whitespace-pre-wrap">
                {s.descripcion}
              </p>
              {n.turno_origen_id !== turno.id &&
                puedeEjecutar &&
                (!recepcionPendiente || n.prioridad === "CRITICA") &&
                puedeSeguirAnteriores && (
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() =>
                      setSeguimiento({ novedad: n, turnoId: turno.id })
                    }
                  >
                    <ChatCircle /> Agregar seguimiento
                  </Button>
                )}
            </div>
          ),
        })
    }
  }
  if (turno?.termino_real)
    eventos.push({
      id: "cierre",
      fecha: turno.termino_real,
      orden: 5,
      icono: CheckCircle,
      contenido: (
        <div>
          <p className="font-medium">Turno finalizado</p>
          <p className="text-sm text-muted-foreground">
            {turno.finalizado_por_nombre || "Responsable autorizado"} registró
            la entrega el {dia(turno.termino_real)}.
          </p>
        </div>
      ),
    })
  eventos.sort((a, b) => a.fecha.localeCompare(b.fecha) || a.orden - b.orden)
  const cantidad =
    data?.novedades.filter(
      (n) => n.turno_origen_id === turno?.id && !n.es_entrega
    ).length ?? 0
  return (
    <section className="space-y-5 rounded-xl border bg-card p-4 sm:p-5">
      <header className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="font-semibold">Bitácora operacional</h2>
          <p className="text-sm text-muted-foreground">
            {turno
              ? `${cantidad} novedades registradas en el turno`
              : "La bitácora comenzará con la apertura del turno."}
          </p>
        </div>
        {puedeEjecutar && turno && (
          <Button disabled={!!error} onClick={() => setNuevo(turno)}>
            <Plus />{" "}
            {recepcionPendiente
              ? "Registrar incidente crítico"
              : "Nueva novedad"}
          </Button>
        )}
      </header>
      {!turno ? null : isLoading ? (
        <ChildrenLoader title="bitácora del turno" />
      ) : error && !data ? (
        <div className="flex items-center gap-2">
          <WarningCircle className="text-destructive" />
          <p className="text-sm">{error.message}</p>
          <Button variant="outline" size="sm" onClick={() => mutate()}>
            Reintentar
          </Button>
        </div>
      ) : (
        <>
          {error && (
            <p className="text-xs text-amber-600">
              Conexión interrumpida. Mostrando la última bitácora disponible.
            </p>
          )}
          <ol className="ml-2 space-y-4 border-l pl-5 sm:ml-3 sm:pl-7">
            {eventos.map(({ id, fecha, icono: Icono, contenido }) => (
              <li key={id} className="relative min-w-0">
                <div className="absolute -left-[30px] grid size-6 place-items-center rounded-full border bg-card sm:-left-[38px]">
                  <Icono className="size-3.5 text-muted-foreground" />
                </div>
                <p className="mb-1 text-xs text-muted-foreground tabular-nums">
                  {hora(fecha)}
                </p>
                {contenido}
              </li>
            ))}
          </ol>
          {!data?.novedades.length && (
            <p className="text-sm text-muted-foreground">
              Todavía no se han registrado novedades en este turno.
            </p>
          )}
        </>
      )}
      {nuevo && (
        <NuevaNovedadSheet
          turno={nuevo}
          recepcionPendiente={recepcionPendiente}
          vigente={turno?.id === nuevo.id && puedeEjecutar}
          cerrar={() => setNuevo(null)}
          onSaved={mutate}
        />
      )}
      {seguimiento && (
        <SeguimientoDialog
          novedad={seguimiento.novedad}
          turnoId={seguimiento.turnoId}
          recepcionPendiente={recepcionPendiente}
          vigente={turno?.id === seguimiento.turnoId && puedeEjecutar}
          cerrar={() => setSeguimiento(null)}
          onSaved={mutate}
        />
      )}
    </section>
  )
}
