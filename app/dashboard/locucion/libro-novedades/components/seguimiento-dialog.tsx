"use client"
import { useState, type FormEvent } from "react"
import {
  CircleNotch,
  ChatCircle,
  Clock,
  CheckCircle,
  Wrench,
  LockSimple,
  ArrowRight,
  FloppyDisk,
  Info,
} from "@phosphor-icons/react"
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@/components/ui/dialog"
import { Button } from "@/components/ui/button"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { Badge } from "@/components/ui/badge"
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group"
import { notify } from "@/lib/toast"
import { useUser } from "@/components/user-provider"
import { ESTADOS, type EstadoNovedad, type Novedad } from "../novedades-types"
import { consultarTurnos } from "../services/turnos-api"
import { LOCUCION_API } from "../hooks/use-novedades"
import { actualizarRecepcion } from "../hooks/use-recepcion"

export default function SeguimientoDialog({
  novedad,
  turnoId,
  vigente,
  recepcionPendiente,
  cerrar,
  onSaved,
}: {
  novedad: Novedad
  turnoId: number
  vigente: boolean
  recepcionPendiente: boolean
  cerrar: () => void
  onSaved: () => Promise<unknown>
}) {
  const { hasPermiso } = useUser()
  const [estado, setEstado] = useState(novedad.estado)
  const [texto, setTexto] = useState("")
  const [guardando, setGuardando] = useState(false)
  const [conflicto, setConflicto] = useState(false)
  const supervisor = hasPermiso("locucion.control-recepcion", "EJECUTAR")
  const puedeEjecutar = hasPermiso("locucion.libro-novedades", "EJECUTAR")
  const bloqueado = recepcionPendiente && novedad.prioridad !== "CRITICA"
  const estadoBloqueado = novedad.estado === "RESUELTA" && !supervisor
  const cambiaEstado = estado !== novedad.estado
  const opciones = [
    {
      value: "PENDIENTE",
      descripcion: "Todavía requiere una acción.",
      icono: Clock,
      color: "text-amber-600 dark:text-amber-400",
      seleccion: "border-amber-500/60 bg-amber-500/10",
    },
    {
      value: "EN_GESTION",
      descripcion: "Se está trabajando en la solución.",
      icono: Wrench,
      color: "text-blue-600 dark:text-blue-400",
      seleccion: "border-blue-500/60 bg-blue-500/10",
    },
    {
      value: "RESUELTA",
      descripcion: "El problema quedó solucionado.",
      icono: CheckCircle,
      color: "text-emerald-600 dark:text-emerald-400",
      seleccion: "border-emerald-500/60 bg-emerald-500/10",
    },
  ] as const
  const estadoActual = opciones.find(
    (opcion) => opcion.value === novedad.estado
  )
  const estadoSeleccionado = opciones.find((opcion) => opcion.value === estado)
  async function guardar(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (
      !texto.trim() ||
      guardando ||
      conflicto ||
      !puedeEjecutar ||
      !vigente ||
      bloqueado
    )
      return
    setGuardando(true)
    try {
      await consultarTurnos(
        `${LOCUCION_API}/novedades/${novedad.id}/seguimientos`,
        {
          turno_id: turnoId,
          version: novedad.version,
          descripcion: texto.trim(),
          estado,
        }
      )
      notify.success("Seguimiento registrado")
      cerrar()
      await Promise.allSettled([onSaved(), actualizarRecepcion(turnoId)])
    } catch (e) {
      if (e instanceof Error && "status" in e && e.status === 409) {
        setConflicto(true)
        await Promise.allSettled([onSaved(), actualizarRecepcion(turnoId)])
      }
      notify.error(
        e instanceof Error ? e.message : "No se pudo registrar el seguimiento"
      )
    } finally {
      setGuardando(false)
    }
  }
  return (
    <Dialog
      open
      onOpenChange={(open) => {
        if (!open && !guardando) cerrar()
      }}
    >
      <DialogContent
        showCloseButton={!guardando}
        className="flex max-h-[90dvh] flex-col gap-0 overflow-hidden p-0 sm:max-w-2xl"
      >
        <DialogHeader className="shrink-0 border-b px-4 py-5 pr-12 sm:px-6 sm:pr-12">
          <div className="flex items-start gap-3">
            <div className="grid size-11 shrink-0 place-items-center rounded-xl bg-primary/10 text-primary">
              <ChatCircle className="size-6" />
            </div>
            <div className="space-y-1">
              <DialogTitle className="text-lg font-semibold">
                Comentar o actualizar novedad
              </DialogTitle>
              <DialogDescription>
                Registra las gestiones realizadas y actualiza el estado cuando
                corresponda.
              </DialogDescription>
            </div>
          </div>
        </DialogHeader>
        <form onSubmit={guardar} className="flex min-h-0 flex-1 flex-col">
          <div className="min-h-0 flex-1 space-y-4 overflow-y-auto px-4 py-4 sm:px-6">
            <section
              className="space-y-3 rounded-xl border bg-muted/20 p-4"
              aria-label="Novedad seleccionada"
            >
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div className="min-w-0 space-y-1">
                  <p className="text-xs text-muted-foreground">
                    {novedad.categoria} · {novedad.autor}
                  </p>
                  <h3 className="font-semibold break-words">
                    {novedad.asunto}
                  </h3>
                </div>
                <Badge variant="outline" className={estadoActual?.color}>
                  {novedad.estado ? ESTADOS[novedad.estado] : "Informativa"}
                </Badge>
              </div>
              <details className="text-sm">
                <summary className="cursor-pointer text-muted-foreground">
                  Ver descripción original
                </summary>
                <p className="mt-2 break-words whitespace-pre-wrap">
                  {novedad.descripcion}
                </p>
              </details>
            </section>
            <section className="space-y-3 rounded-xl border bg-card p-4">
              <h3 className="flex items-center gap-2 font-semibold">
                <ChatCircle className="text-muted-foreground" /> ¿Qué ocurrió
                desde el último registro?
              </h3>
              <div className="space-y-2">
                <Label htmlFor="seguimiento">Comentario *</Label>
                <Textarea
                  id="seguimiento"
                  value={texto}
                  onChange={(e) => setTexto(e.target.value)}
                  maxLength={10000}
                  required
                  rows={5}
                  disabled={guardando}
                  placeholder="Ej. Se contactó al conductor y se confirmó su disponibilidad para el servicio."
                />
                <p className="text-xs text-muted-foreground">
                  Describe las gestiones realizadas, el resultado o lo que aún
                  falta resolver.
                </p>
              </div>
            </section>
            {novedad.tipo === "SEGUIMIENTO" ? (
              <section className="space-y-3 rounded-xl border bg-card p-4">
                <div>
                  <h3 id="estado-seguimiento-label" className="font-semibold">
                    ¿En qué estado queda la novedad?
                  </h3>
                  <p className="mt-1 text-xs text-muted-foreground">
                    Puedes conservar el estado actual si solo quieres agregar un
                    comentario.
                  </p>
                </div>
                <RadioGroup
                  aria-labelledby="estado-seguimiento-label"
                  value={estado}
                  disabled={guardando || estadoBloqueado}
                  onValueChange={(v) =>
                    setEstado((v as EstadoNovedad) ?? novedad.estado)
                  }
                  className="grid gap-2 sm:grid-cols-3"
                >
                  {opciones.map(
                    ({
                      value,
                      descripcion,
                      icono: Icono,
                      color,
                      seleccion,
                    }) => (
                      <label
                        key={value}
                        className={`flex cursor-pointer items-start gap-2 rounded-lg border p-3 transition-colors has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-ring ${estado === value ? seleccion : "hover:bg-muted/40"} ${guardando || estadoBloqueado ? "cursor-not-allowed opacity-70" : ""}`}
                      >
                        <Icono className={`mt-0.5 size-5 shrink-0 ${color}`} />
                        <span className="min-w-0 flex-1">
                          <span className={`block font-medium ${color}`}>
                            {ESTADOS[value]}
                          </span>
                          <span className="mt-1 block text-xs text-muted-foreground">
                            {descripcion}
                          </span>
                        </span>
                        <RadioGroupItem value={value} className="mt-1" />
                      </label>
                    )
                  )}
                </RadioGroup>
                {estadoBloqueado && (
                  <p className="flex items-start gap-2 text-xs text-muted-foreground">
                    <LockSimple className="size-4 shrink-0" /> Solo un
                    supervisor puede reabrir una novedad resuelta. Puedes
                    agregar comentarios.
                  </p>
                )}
                {cambiaEstado && estadoActual && estadoSeleccionado && (
                  <div
                    role="status"
                    className="flex flex-wrap items-center gap-2 rounded-lg border bg-muted/30 p-3 text-xs"
                  >
                    <span className="text-muted-foreground">
                      {novedad.estado === "RESUELTA"
                        ? "Se reabrirá la novedad"
                        : "Cambio de estado"}
                    </span>
                    <Badge variant="outline" className={estadoActual.color}>
                      {ESTADOS[estadoActual.value]}
                    </Badge>
                    <ArrowRight className="text-muted-foreground" />
                    <Badge
                      variant="outline"
                      className={estadoSeleccionado.color}
                    >
                      {ESTADOS[estadoSeleccionado.value]}
                    </Badge>
                  </div>
                )}
              </section>
            ) : (
              <p className="flex items-start gap-2 rounded-lg border bg-muted/20 p-3 text-xs text-muted-foreground">
                <Info className="size-4 shrink-0" /> Esta novedad es
                informativa. Tu comentario quedará registrado en su historial.
              </p>
            )}
            {bloqueado && (
              <p role="alert" className="text-sm text-amber-600">
                Confirma las novedades recibidas antes de guardar este
                seguimiento.
              </p>
            )}
            {(conflicto || !vigente) && (
              <p role="alert" className="text-sm text-amber-600">
                La novedad o el turno cambió. Conserva tu comentario antes de
                cerrar y revisa la información actualizada.
              </p>
            )}
          </div>
          <DialogFooter className="shrink-0 flex-wrap items-center justify-between gap-3 border-t px-4 py-4 sm:px-6">
            <p className="text-xs text-muted-foreground" role="status">
              {guardando
                ? "Guardando seguimiento…"
                : cambiaEstado
                  ? "Se guardará el comentario y el nuevo estado."
                  : "El comentario se agregará al historial."}
            </p>
            <div className="flex flex-wrap justify-end gap-2">
              <Button
                type="button"
                variant="outline"
                disabled={guardando}
                onClick={cerrar}
              >
                Cancelar
              </Button>
              <Button
                type="submit"
                disabled={
                  !texto.trim() ||
                  guardando ||
                  conflicto ||
                  !puedeEjecutar ||
                  !vigente ||
                  bloqueado
                }
              >
                {guardando ? (
                  <CircleNotch className="animate-spin" />
                ) : (
                  <FloppyDisk />
                )}
                {guardando
                  ? "Guardando…"
                  : cambiaEstado
                    ? "Guardar y actualizar"
                    : "Guardar comentario"}
              </Button>
            </div>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
