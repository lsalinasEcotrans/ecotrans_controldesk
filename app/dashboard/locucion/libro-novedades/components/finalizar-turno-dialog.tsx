"use client"
import { useState } from "react"
import { CircleNotch, WarningCircle, CheckCircle } from "@phosphor-icons/react"
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@/components/ui/dialog"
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
        className="max-h-[90dvh] overflow-y-auto sm:max-w-2xl"
      >
        <DialogHeader>
          <DialogTitle>
            {data?.regularizacion ? "Regularizar turno" : "Finalizar turno"}
          </DialogTitle>
          <DialogDescription>
            {data
              ? `Turno ${data.turno.nombre.toLowerCase()} · ${dia(data.turno.fecha_operacional)} · ${hora(data.turno.inicio_programado)}–${hora(data.turno.termino_programado)}`
              : "Revisa la información antes de confirmar."}
          </DialogDescription>
        </DialogHeader>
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
              <div className="flex gap-2 rounded-lg border border-amber-500/30 bg-amber-500/10 p-3 text-sm">
                <WarningCircle className="size-5 shrink-0 text-amber-600" />
                <p>
                  El horario de este turno terminó. Se registrará la hora real
                  de regularización y la salida administrativa al término
                  programado. La nota de entrega se comunicará al turno vigente
                  o al próximo turno.
                </p>
              </div>
            ) : (
              <div className="flex gap-2 rounded-lg border bg-muted/20 p-3 text-sm">
                <WarningCircle className="size-5 shrink-0" />
                <p>
                  Al finalizar, se registrará la salida administrativa de los
                  participantes activos. Las novedades pendientes se mantendrán
                  disponibles para el siguiente turno.{" "}
                  {data.ahora < data.turno.termino_programado &&
                    "Si cierras antes del horario programado, este turno quedará cerrado desde ahora."}
                </p>
              </div>
            )}
            <ResumenEntrega resumen={data.resumen} />
            {data.resumen.recepcion_completada <
              data.resumen.participantes.length && (
              <p className="rounded-lg bg-amber-500/10 p-3 text-sm text-amber-700 dark:text-amber-400">
                Existen operadores con lecturas pendientes. Puedes cerrar el
                turno; la información de recepción quedará registrada.
              </p>
            )}
            <div className="space-y-2">
              <Label htmlFor="nota-entrega">
                {data.regularizacion
                  ? "Motivo e información de regularización *"
                  : "Nota de entrega (opcional)"}
              </Label>
              <Textarea
                id="nota-entrega"
                value={nota}
                onChange={(e) => setNota(e.target.value)}
                rows={4}
                maxLength={10000}
                disabled={ocupado}
                placeholder="Deja información adicional que deba conocer el siguiente turno."
              />
            </div>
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
                {data.regularizacion ? "regularizar" : "finalizar"} el turno.
              </span>
            </label>
          </>
        )}
        <DialogFooter>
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
              {data.regularizacion
                ? "Confirmar regularización"
                : "Confirmar cierre"}
            </Button>
          )}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
