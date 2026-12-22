"use client"

import { useState } from "react"
import Link from "next/link"
import {
  Clock,
  Moon,
  Sun,
  SunHorizon,
  Users,
  UserPlus,
  SignOut,
  CheckCircle,
  WarningCircle,
  ArrowClockwise,
} from "@phosphor-icons/react"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { ChildrenLoader } from "@/components/children-loader"
import { useUser } from "@/components/user-provider"
import { notify } from "@/lib/toast"
import { useTurnoActual } from "./hooks/use-turno-actual"
import { consultarTurnos, ErrorTurno, TURNOS_API } from "./services/turnos-api"
import { dia, hora, type TurnoActual } from "./turnos-types"
import TurnoDialog, { type AccionTurno } from "./components/turno-dialog"
import BitacoraTurno from "./components/bitacora-turno"
import RecepcionTurno from "./components/recepcion-turno"
import FinalizarTurnoDialog from "./components/finalizar-turno-dialog"

export default function Page() {
  const { user, loading, hasPermiso } = useUser()
  const { data, error, isLoading, isValidating, mutate } = useTurnoActual()
  const [accion, setAccion] = useState<AccionTurno | null>(null)
  const [ocupado, setOcupado] = useState(false)
  const [cerrarTurnoId, setCerrarTurnoId] = useState<number | null>(null)
  const [snapshot, setSnapshot] = useState<TurnoActual | null>(null)
  const puedeEjecutar = hasPermiso("locucion.libro-novedades", "EJECUTAR")
  if (loading || isLoading) return <ChildrenLoader title="turno actual" />
  if (!data || !user)
    return (
      <div className="space-y-3 p-6">
        <p role="alert">{error?.message ?? "No se pudo consultar el turno."}</p>
        <Button onClick={() => mutate()}>Reintentar</Button>
      </div>
    )

  const { turno, participantes, pendientes_cierre } = data
  const horario = turno ?? data.horario
  const vigente = turno?.estado === "EN_CURSO"
  const participa = participantes.some(
    (p) => p.usuario_id === user.id && p.activo
  )
  const activos = participantes.filter((p) => p.activo).length
  const tieneParticipacion = participantes.some((p) => p.usuario_id === user.id)
  const Icono =
    horario.horario_turno_id === 1
      ? SunHorizon
      : horario.horario_turno_id === 2
        ? Sun
        : Moon

  function abrirDialogo(nuevaAccion: AccionTurno) {
    if (!data) return
    setSnapshot(data)
    setAccion(nuevaAccion)
  }

  async function confirmar(ids: number[]) {
    if (!snapshot || !accion || ocupado || !puedeEjecutar) return
    setOcupado(true)
    try {
      const ruta =
        accion === "iniciar" ? "/iniciar" : `/${snapshot.turno?.id}/${accion}`
      const payload =
        accion === "iniciar"
          ? {
              horario_turno_id: snapshot.horario.horario_turno_id,
              horario_version_id: snapshot.horario.horario_version_id,
              fecha_operacional: snapshot.horario.fecha_operacional,
              participantes: ids,
            }
          : accion === "participantes"
            ? { usuarios: ids }
            : {}
      await consultarTurnos(TURNOS_API + ruta, payload)
      setAccion(null)
      notify.success(
        accion === "iniciar"
          ? "Turno iniciado correctamente"
          : accion === "salir"
            ? "Salida registrada"
            : "Incorporación registrada"
      )
      await Promise.allSettled([mutate()])
    } catch (e) {
      if (e instanceof ErrorTurno && e.status === 409) {
        const actualizado = await mutate()
        setSnapshot(actualizado ?? null)
        setAccion(
          accion === "iniciar" &&
            actualizado?.turno?.estado === "EN_CURSO" &&
            !actualizado.participantes.some(
              (p) => p.usuario_id === user?.id && p.activo
            )
            ? "incorporarme"
            : null
        )
        notify.error(
          typeof e.detail === "string"
            ? e.detail
            : "Ya existe un turno activo. Revisa la incorporación."
        )
      } else
        notify.error(
          e instanceof Error ? e.message : "No se pudo realizar la operación"
        )
    } finally {
      setOcupado(false)
    }
  }

  return (
    <main className="space-y-5 p-4 sm:p-6">
      <header className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="text-xs text-muted-foreground">
            Locución / Libro de novedades
          </p>
          <h1 className="mt-1 text-2xl font-semibold">Libro de novedades</h1>
          <p className="text-sm text-muted-foreground">
            Registro y continuidad operacional
          </p>
        </div>
        <div className="flex items-center gap-2 text-sm text-muted-foreground">
          <Clock /> {dia(data.ahora)} · {hora(data.ahora)}{" "}
          <Button
            size="icon-sm"
            variant="ghost"
            aria-label="Actualizar turno"
            onClick={() => mutate()}
          >
            <ArrowClockwise className={isValidating ? "animate-spin" : ""} />
          </Button>
        </div>
      </header>
      {error && (
        <p
          role="alert"
          className="rounded-lg border border-amber-500/40 bg-amber-500/10 p-3 text-sm"
        >
          Conexión interrumpida. Se intentará actualizar el turno
          automáticamente.
        </p>
      )}
      {pendientes_cierre.length > 0 && (
        <div className="flex gap-3 rounded-xl border border-amber-500/30 bg-amber-500/10 p-4">
          <WarningCircle className="size-5 shrink-0 text-amber-600" />
          <div>
            <p className="font-medium">
              Turnos anteriores pendientes de cierre
            </p>
            <ul className="mt-2 space-y-2">
              {pendientes_cierre.map((t) => (
                <li
                  key={t.id}
                  className="flex flex-wrap items-center gap-3 text-sm"
                >
                  <span>
                    {t.nombre} · {dia(t.fecha_operacional)}
                  </span>
                  {puedeEjecutar && data.puede_regularizar && (
                    <Button
                      variant="outline"
                      size="sm"
                      disabled={!!error}
                      onClick={() => setCerrarTurnoId(t.id)}
                    >
                      Regularizar cierre
                    </Button>
                  )}
                </li>
              ))}
            </ul>
            <p className="text-sm text-muted-foreground">
              Puedes continuar con el turno actual.
            </p>
          </div>
        </div>
      )}
      <section className="overflow-hidden rounded-xl border bg-card">
        <div className="flex flex-wrap items-start justify-between gap-4 p-5">
          <div className="flex items-start gap-4">
            <div className="grid size-12 place-items-center rounded-xl border bg-muted/50">
              <Icono className="size-6 text-primary" />
            </div>
            <div>
              <h2 className="text-xl font-semibold">
                Turno {horario.nombre.toLowerCase()}
              </h2>
              <p className="text-sm text-muted-foreground">
                {dia(horario.fecha_operacional)} ·{" "}
                {hora(horario.inicio_programado)}–
                {hora(horario.termino_programado)}
                {horario.horario_turno_id === 3 && " del día siguiente"}
              </p>
            </div>
          </div>
          <Badge
            variant="outline"
            className={
              vigente
                ? "border-emerald-500/30 text-emerald-600 dark:text-emerald-400"
                : ""
            }
          >
            {!turno
              ? "Sin iniciar"
              : vigente
                ? "En curso"
                : turno.estado === "FINALIZADO"
                  ? "Finalizado"
                  : "Pendiente de cierre"}
          </Badge>
        </div>
        <div className="grid gap-4 border-t p-5 sm:grid-cols-3">
          <div>
            <p className="text-xs text-muted-foreground">Apertura real</p>
            <p className="mt-1 font-medium">
              {turno ? hora(turno.inicio_real) : "—"}
            </p>
            {turno?.termino_real && (
              <p className="mt-1 text-xs text-muted-foreground">
                Cierre real · {dia(turno.termino_real)}{" "}
                {hora(turno.termino_real)}
              </p>
            )}
          </div>
          <div>
            <p className="text-xs text-muted-foreground">Responsable</p>
            <p className="mt-1 font-medium">
              {turno?.iniciado_por_nombre ?? "—"}
            </p>
          </div>
          <div>
            <p className="text-xs text-muted-foreground">Operadores activos</p>
            <p className="mt-1 font-medium">{activos}</p>
          </div>
        </div>
        <div className="flex flex-wrap items-center justify-between gap-3 border-t bg-muted/20 p-4">
          <p className="text-sm text-muted-foreground">
            {!turno
              ? "El turno todavía no ha sido iniciado."
              : turno.estado === "FINALIZADO"
                ? "El turno ha sido finalizado. La entrega está registrada."
                : participa
                  ? "Estás participando en el turno."
                  : "Actualmente no estás participando en el turno."}
          </p>
          {turno?.estado === "FINALIZADO" &&
            hasPermiso("locucion.historial-turnos", "VER") && (
              <Button
                variant="outline"
                nativeButton={false}
                render={
                  <Link
                    href={`/dashboard/locucion/historial-turnos/${turno.id}`}
                  />
                }
              >
                Ver entrega
              </Button>
            )}
          {puedeEjecutar && (
            <div className="flex flex-wrap gap-2">
              {!turno && (
                <Button
                  disabled={!!error || ocupado}
                  onClick={() => abrirDialogo("iniciar")}
                >
                  <UserPlus /> Iniciar turno
                </Button>
              )}
              {vigente && !participa && (
                <Button
                  disabled={!!error || ocupado}
                  onClick={() => abrirDialogo("incorporarme")}
                >
                  <UserPlus /> Incorporarme
                </Button>
              )}
              {vigente && data.puede_administrar && (
                <Button
                  variant="outline"
                  disabled={!!error || ocupado}
                  onClick={() => abrirDialogo("participantes")}
                >
                  <Users /> Incorporar operadores
                </Button>
              )}
              {vigente && participa && (
                <Button
                  variant="outline"
                  disabled={!!error || ocupado}
                  onClick={() => abrirDialogo("salir")}
                >
                  <SignOut /> Registrar salida
                </Button>
              )}
              {vigente && turno && data.puede_administrar && (
                <Button
                  disabled={!!error || ocupado}
                  onClick={() => setCerrarTurnoId(turno.id)}
                >
                  <CheckCircle /> Finalizar turno
                </Button>
              )}
            </div>
          )}
        </div>
      </section>
      <section className="space-y-4 rounded-xl border bg-card p-5">
        <div className="flex items-center justify-between">
          <h2 className="flex items-center gap-2 font-semibold">
            <Users /> Participantes
          </h2>
          <Badge variant="outline">{activos} activos</Badge>
        </div>
        {participantes.length ? (
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {participantes.map((p) => (
              <div
                key={p.id}
                className="flex items-center gap-3 rounded-lg border p-3"
              >
                <div className="flex size-9 shrink-0 items-center justify-center rounded-full bg-muted font-medium">
                  {p.nombre.slice(0, 1).toUpperCase()}
                </div>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-medium">
                    {p.nombre}
                    {p.usuario_id === user.id && " (tú)"}
                  </p>
                  <p className="text-xs text-muted-foreground">
                    {p.activo
                      ? `Ingreso ${hora(p.entrada_at ?? p.incorporado_at)}`
                      : "Salida registrada"}
                  </p>
                  <p
                    className={`text-xs ${p.recepcion?.completada ? "text-emerald-600 dark:text-emerald-400" : "text-amber-600 dark:text-amber-400"}`}
                  >
                    {p.recepcion?.completada
                      ? "Recepción completada"
                      : `Lecturas ${p.recepcion?.confirmadas ?? 0}/${p.recepcion?.total ?? 0}`}
                  </p>
                </div>
                <Badge
                  variant="outline"
                  className={
                    p.activo ? "text-emerald-600 dark:text-emerald-400" : ""
                  }
                >
                  {p.activo ? "Activo" : "Salió"}
                </Badge>
              </div>
            ))}
          </div>
        ) : (
          <p className="text-sm text-muted-foreground">
            Todavía no hay participantes registrados.
          </p>
        )}
      </section>
      {turno && tieneParticipacion && (
        <RecepcionTurno
          key={turno.id}
          turnoId={turno.id}
          puedeConfirmar={!!vigente && participa && puedeEjecutar && !error}
        />
      )}
      <BitacoraTurno
        turno={turno}
        recepcionPendiente={data.recepcion?.completada !== true}
        puedeEjecutar={!!vigente && participa && puedeEjecutar && !error}
        puedeSeguirAnteriores={hasPermiso(
          "locucion.novedades-pendientes",
          "EJECUTAR"
        )}
      />
      {cerrarTurnoId !== null && (
        <FinalizarTurnoDialog
          key={cerrarTurnoId}
          turnoId={cerrarTurnoId}
          cerrar={() => setCerrarTurnoId(null)}
          onSaved={mutate}
        />
      )}
      {accion && snapshot && (
        <TurnoDialog
          key={accion}
          accion={accion}
          data={snapshot}
          usuarioId={user.id}
          usuarioNombre={user.full_name || user.username}
          ocupado={ocupado}
          cerrar={() => setAccion(null)}
          confirmar={confirmar}
        />
      )}
    </main>
  )
}
