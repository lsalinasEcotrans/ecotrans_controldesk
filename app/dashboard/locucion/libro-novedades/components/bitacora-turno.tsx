"use client"
import { useState } from "react"
import {
  CheckCircle,
  UserPlus,
  SignOut,
  Note,
  ChatCircle,
  CaretDown,
  Plus,
  WarningCircle,
} from "@phosphor-icons/react"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { ChildrenLoader } from "@/components/children-loader"
import { useBitacora } from "../hooks/use-novedades"
import { dia, hora, type Turno } from "../turnos-types"
import { ESTADOS, PRIORIDADES, type Novedad } from "../novedades-types"
import NovedadCard from "./novedad-card"
import SeguimientoDialog from "./seguimiento-dialog"
import NuevaNovedadSheet from "./nueva-novedad-sheet"

export default function BitacoraTurno({
  turno,
  puedeEjecutar,
  puedeSeguirAnteriores,
  recepcionPendiente,
  historico = false,
  soloCriticas = false,
}: {
  turno: Turno | null
  puedeEjecutar: boolean
  puedeSeguirAnteriores: boolean
  recepcionPendiente: boolean
  historico?: boolean
  soloCriticas?: boolean
}) {
  const { data, error, isLoading, mutate } = useBitacora(turno?.id)
  const [filtro, setFiltro] = useState("TODAS")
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
    novedad?: Novedad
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
          novedad: n,
          fecha: n.created_at,
          orden: 3,
          icono: Note,
          contenido: (
            <NovedadCard
              novedad={n}
              sinEnlace={historico}
              mostrarDetalle={!historico}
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
          novedad: n,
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
                    <ChatCircle /> Comentar o actualizar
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
  const filas =
    data?.novedades.filter(
      (n) =>
        (n.turno_origen_id === turno?.id ||
          n.seguimientos.some((s) => s.turno_id === turno?.id)) &&
        (filtro === "TODAS" || n.estado === filtro)
    ) ?? []
  const actividad = historico
    ? eventos
    : eventos.filter((evento) => !evento.novedad)
  const cantidad =
    data?.novedades.filter(
      (n) => n.turno_origen_id === turno?.id && !n.es_entrega
    ).length ?? 0
  return (
    <section className="space-y-5 rounded-xl border bg-card p-4 sm:p-5">
      <header className="flex flex-wrap items-center justify-between gap-3">
        {!soloCriticas && (
          <div>
            <h2 className="text-xl font-semibold">
              {historico ? "Bitácora operacional" : "Novedades del turno"}
            </h2>
            <p className="text-sm text-muted-foreground">
              {turno
                ? `${cantidad} novedades registradas en el turno`
                : "La bitácora comenzará con la apertura del turno."}
            </p>
          </div>
        )}
        {puedeEjecutar && turno && (
          <Button disabled={!!error} onClick={() => setNuevo(turno)}>
            <Plus />{" "}
            {recepcionPendiente
              ? "Registrar incidente crítico"
              : "Nueva novedad"}
          </Button>
        )}
      </header>
      {soloCriticas || !turno ? null : isLoading ? (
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
          {!historico && (
            <div
              className="flex flex-wrap gap-2"
              role="group"
              aria-label="Filtrar novedades"
            >
              {[
                ["TODAS", "Todas"],
                ["PENDIENTE", "Pendientes"],
                ["EN_GESTION", "En gestión"],
                ["RESUELTA", "Resueltas"],
              ].map(([valor, etiqueta]) => (
                <Button
                  key={valor}
                  variant={filtro === valor ? "secondary" : "ghost"}
                  size="sm"
                  aria-pressed={filtro === valor}
                  onClick={() => setFiltro(valor)}
                >
                  {etiqueta}
                </Button>
              ))}
            </div>
          )}
          {!historico && (
            <div className="divide-y rounded-xl border">
              {filas.map((n) => {
                const ultimo = n.seguimientos.at(-1)
                const anterior = n.turno_origen_id !== turno.id
                const puedeComentar =
                  puedeEjecutar &&
                  (!anterior || puedeSeguirAnteriores) &&
                  (!recepcionPendiente || n.prioridad === "CRITICA")
                return (
                  <details key={n.id} className="group">
                    <summary className="flex cursor-pointer list-none items-center gap-3 px-4 py-4 hover:bg-muted/30 focus-visible:ring-2 focus-visible:ring-ring [&::-webkit-details-marker]:hidden">
                      <span className="text-sm text-muted-foreground tabular-nums">
                        {hora(anterior ? ultimo!.created_at : n.created_at)}
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="block text-base font-semibold break-words">
                          {n.asunto}
                        </span>
                        <span className="block truncate text-sm text-muted-foreground">
                          {[
                            n.convenio_nombre,
                            ...n.moviles.map((m) => m.nombre),
                          ]
                            .filter(Boolean)
                            .join(" · ") || n.categoria}
                        </span>
                      </span>
                      <span className="flex flex-col items-end gap-1 text-xs sm:flex-row sm:items-center">
                        {n.prioridad !== "NORMAL" && (
                          <span
                            className={
                              n.prioridad === "CRITICA"
                                ? "text-red-600 dark:text-red-400"
                                : "text-amber-600 dark:text-amber-400"
                            }
                          >
                            {PRIORIDADES[n.prioridad]}
                          </span>
                        )}
                        <Badge
                          variant="outline"
                          className={
                            n.estado === "PENDIENTE"
                              ? "bg-amber-500/10 text-amber-700 dark:text-amber-400"
                              : n.estado === "EN_GESTION"
                                ? "bg-blue-500/10 text-blue-700 dark:text-blue-400"
                                : n.estado === "RESUELTA"
                                  ? "bg-emerald-500/10 text-emerald-700 dark:text-emerald-400"
                                  : ""
                          }
                        >
                          {n.estado ? ESTADOS[n.estado] : "Informativa"}
                        </Badge>
                      </span>
                      <CaretDown className="shrink-0 group-open:rotate-180" />
                    </summary>
                    <div className="space-y-2 bg-muted/20 p-3">
                      <NovedadCard
                        novedad={n}
                        mostrarDetalle
                        onSeguimiento={
                          puedeComentar
                            ? () =>
                                setSeguimiento({
                                  novedad: n,
                                  turnoId: turno.id,
                                })
                            : undefined
                        }
                      />
                      {ultimo && (
                        <div className="rounded-lg border bg-card p-3 text-sm">
                          <p className="text-xs text-muted-foreground">
                            Último comentario · {ultimo.autor} ·{" "}
                            {dia(ultimo.created_at)} {hora(ultimo.created_at)}
                          </p>
                          <p className="mt-1 break-words whitespace-pre-wrap">
                            {ultimo.descripcion}
                          </p>
                        </div>
                      )}
                    </div>
                  </details>
                )
              })}
            </div>
          )}
          <details open={historico || undefined} className="space-y-3">
            {!historico && (
              <summary className="cursor-pointer text-sm text-muted-foreground">
                Actividad del equipo
              </summary>
            )}
            <ol className="ml-2 space-y-4 border-l pl-5 sm:ml-3 sm:pl-7">
              {actividad.map(({ id, fecha, icono: Icono, contenido }) => (
                <li key={id} className="relative min-w-0">
                  <div className="absolute -left-[30px] grid size-6 place-items-center rounded-full border bg-card sm:-left-[38px]">
                    <Icono className="size-3.5 text-muted-foreground" />
                  </div>
                  <p className="mb-1 text-sm text-muted-foreground tabular-nums">
                    {hora(fecha)}
                  </p>
                  {contenido}
                </li>
              ))}
            </ol>
          </details>
          {!historico && filtro !== "TODAS" && filas.length === 0 && (
            <p className="text-sm text-muted-foreground">
              No hay novedades con este estado.
            </p>
          )}
          {(historico || filtro === "TODAS") &&
            !(historico ? data?.novedades.length : filas.length) && (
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
