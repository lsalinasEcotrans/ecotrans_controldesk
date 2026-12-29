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
  CaretDown,
  Question,
} from "@phosphor-icons/react"
import {
  DropdownMenu,
  DropdownMenuTrigger,
  DropdownMenuContent,
  DropdownMenuItem,
} from "@/components/ui/dropdown-menu"
import {
  Sheet,
  SheetTrigger,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetDescription,
} from "@/components/ui/sheet"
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
  const finalizado = turno?.estado === "FINALIZADO"
  const lecturaCompleta = data.recepcion?.completada === true
  const etapa = finalizado ? 3 : !participa ? 0 : !lecturaCompleta ? 1 : 2
  const puedeGestionar =
    puedeEjecutar && vigente && (participa || data.puede_administrar)
  const enLectura = vigente && participa && !lecturaCompleta && puedeEjecutar
  const enLibro = vigente && (participa || !puedeEjecutar) && !enLectura
  const encargado = participantes.find(
    (p) => p.usuario_id === turno?.encargado_id
  )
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

  async function confirmar(ids: number[], encargadoId?: number) {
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
              encargado_id: encargadoId,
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

  const menuTurno = puedeGestionar && (
    <DropdownMenu>
      <DropdownMenuTrigger
        render={<Button variant="outline" disabled={!!error || ocupado} />}
      >
        Gestionar turno <CaretDown />
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="min-w-60">
        {data.puede_administrar && (
          <DropdownMenuItem onClick={() => abrirDialogo("participantes")}>
            <Users /> Agregar compañeros
          </DropdownMenuItem>
        )}
        {participa && (
          <DropdownMenuItem onClick={() => abrirDialogo("salir")}>
            <SignOut /> Terminar mi participación
          </DropdownMenuItem>
        )}
        {turno && data.puede_cerrar && (
          <DropdownMenuItem onClick={() => setCerrarTurnoId(turno.id)}>
            <CheckCircle /> Cerrar y entregar turno
          </DropdownMenuItem>
        )}
      </DropdownMenuContent>
    </DropdownMenu>
  )
  return (
    <main className="space-y-3 p-4 sm:p-6">
      <header className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="text-xs text-muted-foreground">
            Locución / Libro de novedades
          </p>
          <h1 className="mt-1 text-2xl font-semibold">
            {enLectura
              ? "Lecturas pendientes"
              : enLibro || finalizado
                ? "Libro de novedades"
                : "Ingreso al turno"}
          </h1>
          <p className="text-sm text-muted-foreground">
            {enLectura
              ? "Confirma tus lecturas para entrar al libro."
              : enLibro
                ? "Registra y actualiza las novedades del turno."
                : "Revisa el estado del turno."}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2 text-sm text-muted-foreground">
          <Sheet>
            <SheetTrigger render={<Button variant="outline" size="sm" />}>
              <Question /> ¿Cómo funciona?
            </SheetTrigger>
            <SheetContent className="overflow-y-auto">
              <SheetHeader>
                <SheetTitle>Cómo usar el libro de novedades</SheetTitle>
                <SheetDescription>
                  Ingreso, lectura y trabajo en el libro.
                </SheetDescription>
              </SheetHeader>
              <ol className="space-y-5 px-5 pb-5">
                {[
                  [
                    "Ingreso",
                    "Inicia el turno y elige al encargado si eres el primero en llegar. Si ya está abierto, selecciona Unirme al turno.",
                  ],
                  [
                    "Lectura",
                    "Lee las novedades recibidas y confirma cada una. Puedes registrar incidentes críticos mientras lees.",
                  ],
                  [
                    "Operación",
                    "Registra los incidentes en Nueva novedad. Abre el detalle para consultar comentarios o actualizar su estado.",
                  ],
                  [
                    "Entrega",
                    "Termina tu participación cuando te retires. El encargado o supervisor puede cerrar y entregar el turno para todo el equipo.",
                  ],
                ].map(([titulo, descripcion], index) => (
                  <li key={titulo} className="flex gap-3">
                    <span className="grid size-8 shrink-0 place-items-center rounded-full bg-primary/10 font-semibold">
                      {index + 1}
                    </span>
                    <div>
                      <p className="font-medium">{titulo}</p>
                      <p className="mt-1 text-muted-foreground">
                        {descripcion}
                      </p>
                    </div>
                  </li>
                ))}
              </ol>
            </SheetContent>
          </Sheet>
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
      {puedeEjecutar && (!turno || (vigente && !participa)) ? (
        <section className="mx-auto flex max-w-lg flex-col items-center gap-4 rounded-xl border bg-card px-5 py-10 text-center">
          <Icono className="size-9 text-primary" />
          <div>
            <h2 className="text-xl font-semibold">
              Turno {horario.nombre.toLowerCase()}
            </h2>
            <p className="text-sm text-muted-foreground">
              {hora(horario.inicio_programado)}–
              {hora(horario.termino_programado)}
            </p>
          </div>
          {turno ? (
            <div className="space-y-1">
              <p>
                Encargado del turno · <strong>{turno.encargado_nombre}</strong>
              </p>
              {!encargado?.activo && (
                <p className="text-sm text-muted-foreground">
                  {encargado ? "Salida registrada" : "Aún no se incorpora"}
                </p>
              )}
              <p className="text-sm text-muted-foreground">
                {activos} operadores activos
              </p>
            </div>
          ) : (
            <p className="text-sm text-muted-foreground">
              Elige al encargado y agrega a los compañeros que ya llegaron.
            </p>
          )}
          <Button
            size="lg"
            disabled={!!error || ocupado}
            onClick={() => abrirDialogo(turno ? "incorporarme" : "iniciar")}
          >
            <UserPlus /> {turno ? "Unirme al turno" : "Iniciar turno"}
          </Button>
          {menuTurno}
        </section>
      ) : (
        <section className="overflow-hidden rounded-xl border bg-card">
          <div className="flex flex-wrap items-center gap-3 px-4 py-3">
            <Icono className="size-5 text-muted-foreground" />
            <h2 className="font-medium">
              Turno {horario.nombre.toLowerCase()}
            </h2>
            <span className="text-xs text-muted-foreground">
              {hora(horario.inicio_programado)}–
              {hora(horario.termino_programado)}
            </span>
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
            <span className="text-xs text-muted-foreground">
              {["Ingreso", "Lectura", "Operación", "Entrega"][etapa]}
            </span>
            {turno && (
              <span className="text-sm">
                Encargado · <strong>{turno.encargado_nombre}</strong>
                {vigente && !encargado?.activo && (
                  <span className="text-muted-foreground">
                    {" "}
                    · {encargado ? "Salida registrada" : "Aún no se incorpora"}
                  </span>
                )}
              </span>
            )}
            <div className="ml-auto flex flex-wrap gap-2">
              {finalizado && hasPermiso("locucion.historial-turnos", "VER") && (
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
              {menuTurno}
            </div>
          </div>
          {finalizado && (
            <p className="px-4 pb-3 text-sm text-muted-foreground">
              Entrega registrada. Próximo turno el{" "}
              {dia(horario.termino_programado)} a las{" "}
              {hora(horario.termino_programado)}.
            </p>
          )}
          {!enLectura && !enLibro && (
            <details className="border-t px-4 py-2 text-xs text-muted-foreground">
              <summary className="cursor-pointer">
                Información del turno · {dia(horario.fecha_operacional)} ·{" "}
                {activos} activos
              </summary>
              <div className="flex flex-wrap items-center gap-x-5 gap-y-2 px-5 pb-4 text-sm text-muted-foreground">
                {turno && (
                  <span>
                    Abierto por{" "}
                    <strong className="text-foreground">
                      {turno.iniciado_por_nombre}
                    </strong>{" "}
                    a las {hora(turno.inicio_real)}
                  </span>
                )}
                <span className="flex items-center gap-1.5">
                  <Users /> {activos} operadores activos
                </span>
                {participa && lecturaCompleta && (
                  <span className="flex items-center gap-1.5 text-emerald-600 dark:text-emerald-400">
                    <CheckCircle /> Lectura completada
                  </span>
                )}
              </div>
              <ol
                aria-label="Etapas del turno"
                className="grid grid-cols-4 gap-2 border-t px-4 py-4 sm:px-5"
              >
                {["Ingreso", "Lectura", "Operación", "Entrega"].map(
                  (nombre, index) => {
                    const completa =
                      index === 0
                        ? tieneParticipacion
                        : index === 1
                          ? lecturaCompleta
                          : index === 2
                            ? finalizado && tieneParticipacion
                            : finalizado
                    const actual = index === etapa && !finalizado
                    return (
                      <li
                        key={nombre}
                        aria-current={actual ? "step" : undefined}
                        className="flex min-w-0 flex-col gap-2"
                      >
                        <div className="flex items-center gap-2">
                          <span
                            className={`grid size-8 shrink-0 place-items-center rounded-full text-sm font-medium ${completa ? "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400" : actual ? "bg-primary text-primary-foreground" : "bg-muted text-muted-foreground"}`}
                          >
                            {completa ? (
                              <CheckCircle className="size-5" />
                            ) : (
                              index + 1
                            )}
                          </span>
                          {index < 3 && (
                            <span className="h-px flex-1 bg-border" />
                          )}
                        </div>
                        <span
                          className={`text-xs sm:text-sm ${actual ? "font-semibold" : "text-muted-foreground"}`}
                        >
                          {nombre}
                        </span>
                      </li>
                    )
                  }
                )}
              </ol>
            </details>
          )}
        </section>
      )}
      {(enLibro || enLectura || finalizado) && (
        <BitacoraTurno
          soloCriticas={enLectura}
          turno={turno}
          recepcionPendiente={data.recepcion?.completada !== true}
          puedeEjecutar={!!vigente && participa && puedeEjecutar && !error}
          puedeSeguirAnteriores={hasPermiso(
            "locucion.novedades-pendientes",
            "EJECUTAR"
          )}
        />
      )}
      {turno &&
        tieneParticipacion &&
        (enLectura || !puedeEjecutar || finalizado) && (
          <RecepcionTurno
            key={turno.id}
            turnoId={turno.id}
            soloPendientes={enLectura}
            puedeConfirmar={!!vigente && participa && puedeEjecutar && !error}
          />
        )}
      {(enLibro || finalizado) && (
        <details className="group rounded-xl border bg-card p-4 sm:p-5">
          <summary className="flex cursor-pointer list-none items-center justify-between gap-3 [&::-webkit-details-marker]:hidden">
            <span className="flex items-center gap-2 font-medium">
              <Users /> Participantes{" "}
              <Badge variant="outline">{activos} activos</Badge>
            </span>
            <CaretDown className="transition-transform group-open:rotate-180" />
          </summary>
          <div className="mt-4">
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
          </div>
        </details>
      )}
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
