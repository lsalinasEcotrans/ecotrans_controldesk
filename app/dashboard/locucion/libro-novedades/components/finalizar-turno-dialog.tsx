"use client"
import { useState } from "react"
import {
  CircleNotch,
  WarningCircle,
  CheckCircle,
  ClipboardText,
  Note,
  Clock,
  Users,
} from "@phosphor-icons/react"
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@/components/ui/dialog"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Checkbox } from "@/components/ui/checkbox"
import { Textarea } from "@/components/ui/textarea"
import { Label } from "@/components/ui/label"
import { ChildrenLoader } from "@/components/children-loader"
import { notify } from "@/lib/toast"
import { consultarTurnos, ErrorTurno, TURNOS_API } from "../services/turnos-api"
import { usePreviaCierre, actualizarCierre } from "../hooks/use-entregas"
import { dia, hora } from "../turnos-types"
import ResumenEntrega from "./resumen-entrega"

export default function FinalizarTurnoDialog({
  turnoId,
  cerrar,
  onSaved,
}: {
  turnoId: number
  cerrar: () => void
  onSaved: () => Promise<unknown>
}) {
  const { data, error, mutate, isLoading, isValidating } =
    usePreviaCierre(turnoId)
  const [nota, setNota] = useState("")
  const [revisionConfirmada, setRevisionConfirmada] = useState<string | null>(
    null
  )
  const [ocupado, setOcupado] = useState(false)
  const confirmado = !!data && revisionConfirmada === data.revision
  const cierreAnticipado =
    !!data &&
    !data.regularizacion &&
    Date.parse(data.ahora) < Date.parse(data.turno.termino_programado)
  const activos =
    data?.resumen.participantes.filter((p) => p.activo).length ?? 0
  const lecturasPendientes =
    (data?.resumen.participantes.length ?? 0) -
    (data?.resumen.recepcion_completada ?? 0)
  async function finalizar() {
    if (
      !data ||
      !confirmado ||
      ocupado ||
      (data.regularizacion && !nota.trim())
    )
      return
    setOcupado(true)
    try {
      const respuesta = await consultarTurnos<{
        existente: boolean
        receptor_id?: number | null
      }>(`${TURNOS_API}/${turnoId}/finalizar`, {
        revision: data.revision,
        nota,
        confirma: true,
      })
      notify.success(
        respuesta.existente
          ? "El turno ya estaba finalizado"
          : data.regularizacion
            ? "Turno regularizado correctamente"
            : "Turno finalizado correctamente"
      )
      cerrar()
      await Promise.allSettled([
        onSaved(),
        actualizarCierre(turnoId, respuesta.receptor_id),
      ])
    } catch (e) {
      if (e instanceof ErrorTurno && e.status === 409) {
        setRevisionConfirmada(null)
        await Promise.allSettled([mutate(), actualizarCierre(turnoId)])
      }
      notify.error(
        e instanceof Error ? e.message : "No se pudo finalizar el turno"
      )
    } finally {
      setOcupado(false)
    }
  }
  return (
    <Dialog
      open
      onOpenChange={(open) => {
        if (!open && !ocupado) cerrar()
      }}
    >
      <DialogContent
        showCloseButton={!ocupado}
        className="flex max-h-[90dvh] flex-col gap-0 overflow-hidden p-0 sm:max-w-2xl"
      >
        <DialogHeader className="shrink-0 border-b px-4 py-5 pr-12 sm:px-6 sm:pr-12">
          <div className="flex items-start gap-3">
            <div className="grid size-11 shrink-0 place-items-center rounded-xl bg-primary/10 text-primary">
              <ClipboardText className="size-6" />
            </div>
            <div className="space-y-1">
              <DialogTitle className="text-lg font-semibold">
                {data?.regularizacion
                  ? "Regularizar turno"
                  : "Cerrar y entregar turno"}
              </DialogTitle>
              <DialogDescription>
                Revisa el resumen y deja la información que necesitará el equipo
                que recibe.
              </DialogDescription>
              {data && (
                <Badge variant="outline" className="mt-1">
                  Turno {data.turno.nombre.toLowerCase()} ·{" "}
                  {dia(data.turno.fecha_operacional)} ·{" "}
                  {hora(data.turno.inicio_programado)}–
                  {hora(data.turno.termino_programado)}
                </Badge>
              )}
            </div>
          </div>
        </DialogHeader>
        <div className="min-h-0 flex-1 space-y-4 overflow-y-auto px-4 py-5 sm:px-6">
          {isLoading ? (
            <ChildrenLoader title="resumen de entrega" />
          ) : error || !data ? (
            <div className="space-y-2">
              <p role="alert" className="text-sm text-destructive">
                {error?.message ?? "No se pudo consultar el resumen"}
              </p>
              <Button variant="outline" onClick={() => mutate()}>
                Reintentar
              </Button>
            </div>
          ) : (
            <>
              {data.regularizacion ? (
                <div className="flex gap-3 rounded-xl border border-amber-500/30 bg-amber-500/10 p-4 text-sm">
                  <WarningCircle className="size-5 shrink-0 text-amber-600" />
                  <div className="space-y-1">
                    <p className="font-semibold">
                      Turno pendiente de regularización
                    </p>
                    <p>
                      El horario de este turno terminó. Se registrará la hora
                      real de regularización y la salida administrativa al
                      término programado. La nota de entrega se comunicará al
                      turno vigente o al próximo turno.
                    </p>
                  </div>
                </div>
              ) : (
                <div className="space-y-3 rounded-xl border bg-muted/20 p-4 text-sm">
                  <div className="flex items-start gap-3">
                    <Users className="size-5 shrink-0 text-muted-foreground" />
                    <div className="space-y-1">
                      <p className="font-semibold">
                        El cierre finaliza el turno de todo el equipo
                      </p>
                      <p className="text-muted-foreground">
                        Se registrará la salida de {activos}{" "}
                        {activos === 1
                          ? "participante activo"
                          : "participantes activos"}
                        . Las novedades pendientes quedarán disponibles para el
                        siguiente turno.
                      </p>
                    </div>
                  </div>
                  {cierreAnticipado && (
                    <div className="flex items-start gap-2 rounded-lg border border-amber-500/30 bg-amber-500/10 p-3">
                      <Clock className="size-5 shrink-0 text-amber-600 dark:text-amber-400" />
                      <div>
                        <p className="font-medium text-amber-700 dark:text-amber-400">
                          Estás cerrando antes del horario programado
                        </p>
                        <p className="mt-1 text-xs text-muted-foreground">
                          El próximo turno estará disponible el{" "}
                          {dia(data.turno.termino_programado)} a las{" "}
                          {hora(data.turno.termino_programado)}.
                        </p>
                      </div>
                    </div>
                  )}
                </div>
              )}
              <div className="space-y-1">
                <h3 className="font-semibold">
                  1. Revisa el resumen del turno
                </h3>
                <p className="text-xs text-muted-foreground">
                  Comprueba lo registrado, los pendientes de traspaso y las
                  lecturas del equipo.
                </p>
              </div>
              <ResumenEntrega resumen={data.resumen} />
              {lecturasPendientes > 0 && (
                <div className="flex items-start gap-2 rounded-lg border border-amber-500/30 bg-amber-500/10 p-3 text-sm text-amber-700 dark:text-amber-400">
                  <WarningCircle className="size-5 shrink-0" />
                  <p>
                    {lecturasPendientes}{" "}
                    {lecturasPendientes === 1
                      ? "operador tiene lecturas pendientes"
                      : "operadores tienen lecturas pendientes"}
                    . Puedes cerrar el turno y quedará registrado el estado de
                    sus lecturas.
                  </p>
                </div>
              )}
              <section className="space-y-3 rounded-xl border bg-card p-4">
                <div>
                  <h3 className="flex items-center gap-2 font-semibold">
                    <Note className="text-muted-foreground" /> 2. Deja una nota
                    de entrega
                  </h3>
                  <p className="mt-1 text-xs text-muted-foreground">
                    Agrega información que ayude al equipo a continuar el
                    trabajo.
                  </p>
                </div>
                <div className="space-y-2">
                  <Label htmlFor="nota-entrega">
                    {data.regularizacion
                      ? "Motivo e información de regularización *"
                      : "Nota para el siguiente turno (opcional)"}
                  </Label>
                  <Textarea
                    id="nota-entrega"
                    value={nota}
                    onChange={(e) => setNota(e.target.value)}
                    rows={4}
                    maxLength={10000}
                    disabled={ocupado}
                    placeholder="Ej. Se espera confirmación del cliente. Revisar la asignación del servicio al ingresar."
                  />
                </div>
              </section>
              <section className="space-y-3 rounded-xl border bg-card p-4">
                <h3 className="font-semibold">3. Confirma la entrega</h3>
                <label className="flex cursor-pointer items-start gap-3 text-sm">
                  <Checkbox
                    checked={confirmado}
                    onCheckedChange={(v) =>
                      setRevisionConfirmada(v ? data.revision : null)
                    }
                    disabled={ocupado || isValidating}
                  />
                  <span>
                    Confirmo que revisé el resumen y deseo{" "}
                    {data.regularizacion ? "regularizar" : "finalizar"} el
                    turno.
                  </span>
                </label>
                {isValidating && (
                  <p role="status" className="text-xs text-muted-foreground">
                    Actualizando el resumen del turno…
                  </p>
                )}
                {revisionConfirmada !== null && !confirmado && (
                  <p
                    role="alert"
                    className="text-xs text-amber-600 dark:text-amber-400"
                  >
                    El resumen se actualizó. Revísalo y confirma nuevamente.
                  </p>
                )}
              </section>
            </>
          )}
        </div>
        <DialogFooter className="shrink-0 flex-wrap items-center justify-between gap-3 border-t px-4 py-4 sm:px-6">
          <p className="text-xs text-muted-foreground" role="status">
            {ocupado
              ? "Registrando entrega…"
              : !data || error
                ? "Esperando resumen del turno"
                : !confirmado
                  ? "Confirma la revisión para continuar."
                  : data.regularizacion && !nota.trim()
                    ? "Ingresa el motivo de regularización."
                    : "Todo listo para confirmar."}
          </p>
          <div className="flex flex-wrap justify-end gap-2">
            <Button variant="outline" onClick={cerrar} disabled={ocupado}>
              Cancelar
            </Button>
            {data && (
              <Button
                disabled={
                  ocupado ||
                  isValidating ||
                  !!error ||
                  !confirmado ||
                  (data.regularizacion && !nota.trim())
                }
                onClick={finalizar}
              >
                {ocupado ? (
                  <CircleNotch className="animate-spin" />
                ) : (
                  <CheckCircle />
                )}
                {ocupado
                  ? "Guardando…"
                  : data.regularizacion
                    ? "Confirmar regularización"
                    : "Confirmar entrega"}
              </Button>
            )}
          </div>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
