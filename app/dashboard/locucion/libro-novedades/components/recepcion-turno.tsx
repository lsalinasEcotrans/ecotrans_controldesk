"use client"
import { useState } from "react"
import {
  CheckCircle,
  WarningCircle,
  CaretDown,
  CaretUp,
  CircleNotch,
  BookOpen,
} from "@phosphor-icons/react"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { ChildrenLoader } from "@/components/children-loader"
import { notify } from "@/lib/toast"
import {
  actualizarRecepcion,
  recepcionKey,
  useRecepcion,
} from "../hooks/use-recepcion"
import { consultarTurnos } from "../services/turnos-api"
import { dia, hora } from "../turnos-types"
import type { Traspaso } from "../recepcion-types"
import NovedadCard from "./novedad-card"

const motivos = {
  TURNO_ANTERIOR: "Turno anterior",
  PENDIENTE_ANTERIOR: "Pendiente de turnos anteriores",
  SEGUIMIENTO: "Seguimiento actualizado",
  ENTREGA: "Entrega de turno",
}

export default function RecepcionTurno({
  turnoId,
  puedeConfirmar,
}: {
  turnoId: number
  puedeConfirmar: boolean
}) {
  const { data, error, isLoading, mutate } = useRecepcion(turnoId)
  const [abierta, setAbierta] = useState<boolean | null>(null)
  const [confirmando, setConfirmando] = useState<number | null>(null)
  const resumen = data?.resumen
  const pendiente = !!resumen?.pendientes
  const expandida = abierta ?? pendiente
  async function confirmar(item: Traspaso) {
    if (!puedeConfirmar || confirmando !== null || item.confirmado_at) return
    setConfirmando(item.novedad_id)
    try {
      await consultarTurnos(
        `${recepcionKey(turnoId)}/${item.novedad_id}/confirmar`,
        { version: item.version_requerida }
      )
      notify.success("Lectura confirmada")
      await actualizarRecepcion(turnoId)
    } catch (e) {
      notify.error(
        e instanceof Error ? e.message : "No se pudo confirmar la lectura"
      )
      await actualizarRecepcion(turnoId)
    } finally {
      setConfirmando(null)
    }
  }
  if (isLoading) return <ChildrenLoader title="recepción de novedades" />
  if (!data)
    return (
      <section className="space-y-2 rounded-xl border bg-card p-4">
        <p className="font-medium">Recepción del turno anterior</p>
        <p role="alert" className="text-sm text-destructive">
          {error?.message ?? "No se pudo consultar la recepción"}
        </p>
        <Button variant="outline" onClick={() => mutate()}>
          Reintentar
        </Button>
      </section>
    )
  const porcentaje = resumen?.total
    ? Math.round((resumen.confirmadas / resumen.total) * 100)
    : 100
  return (
    <section
      id="recepcion"
      className={`space-y-4 rounded-xl border bg-card p-4 sm:p-5 ${pendiente ? "border-amber-500/40" : ""}`}
    >
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-start gap-3">
          <div
            className={`grid size-10 shrink-0 place-items-center rounded-lg ${pendiente ? "bg-amber-500/10 text-amber-600 dark:text-amber-400" : "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400"}`}
          >
            {pendiente ? (
              <BookOpen className="size-5" />
            ) : (
              <CheckCircle className="size-5" />
            )}
          </div>
          <div>
            <h2 className="font-semibold">Recepción del turno anterior</h2>
            {data.turno_anterior ? (
              <p className="text-xs text-muted-foreground">
                Turno {data.turno_anterior.nombre.toLowerCase()} ·{" "}
                {dia(data.turno_anterior.fecha_operacional)} ·{" "}
                {hora(data.turno_anterior.inicio_programado)}–
                {hora(data.turno_anterior.termino_programado)}
              </p>
            ) : (
              <p className="text-xs text-muted-foreground">
                Primer turno registrado
              </p>
            )}
          </div>
        </div>
        <Badge
          variant="outline"
          className={
            pendiente
              ? "border-amber-500/30 text-amber-600 dark:text-amber-400"
              : "border-emerald-500/30 text-emerald-600 dark:text-emerald-400"
          }
        >
          {pendiente ? "Pendiente" : "Completada"}
        </Badge>
      </div>
      {error && (
        <p role="alert" className="text-xs text-amber-600">
          Conexión interrumpida. Se actualizará automáticamente.
        </p>
      )}
      {data.resumen.total > 0 ? (
        <>
          <div className="space-y-2">
            <div className="flex justify-between gap-2 text-sm">
              <span className="font-medium">Confirmación de lectura</span>
              <span className="text-muted-foreground tabular-nums">
                {data.resumen.confirmadas} de {data.resumen.total}
              </span>
            </div>
            <div
              role="progressbar"
              aria-label="Progreso de recepción"
              aria-valuenow={porcentaje}
              aria-valuemin={0}
              aria-valuemax={100}
              className="h-2 overflow-hidden rounded-full bg-muted"
            >
              <div
                className="h-full rounded-full bg-emerald-500 transition-[width]"
                style={{ width: `${porcentaje}%` }}
              />
            </div>
          </div>
          {pendiente && (
            <div className="flex items-start gap-2 rounded-lg border border-amber-500/20 bg-amber-500/10 p-3 text-sm">
              <WarningCircle className="size-5 shrink-0 text-amber-600" />
              <span>
                Confirma las novedades recibidas para registrar novedades y
                seguimientos normales. Los incidentes críticos siguen
                disponibles.
              </span>
            </div>
          )}
          <div className="flex justify-end">
            <Button
              variant="outline"
              size="sm"
              onClick={() => setAbierta(!expandida)}
              aria-expanded={expandida}
            >
              {expandida ? <CaretUp /> : <CaretDown />}
              {expandida ? "Ocultar recepción" : "Revisar novedades"}
            </Button>
          </div>
          {expandida && (
            <div className="space-y-3">
              {[...data.novedades]
                .sort(
                  (a, b) =>
                    Number(!!a.confirmado_at) - Number(!!b.confirmado_at)
                )
                .map((item) => (
                  <div
                    key={item.novedad_id}
                    className={`overflow-hidden rounded-xl border ${!item.confirmado_at ? "border-amber-500/30" : ""}`}
                  >
                    <div className="flex flex-wrap justify-between gap-2 bg-muted/30 px-3 py-2 text-xs text-muted-foreground">
                      <span>
                        {motivos[item.tipo_recepcion]} ·{" "}
                        {dia(item.novedad.created_at)} ·{" "}
                        {hora(item.novedad.created_at)}
                      </span>
                      {item.version_requerida > 1 && (
                        <Badge variant="outline">
                          Actualizada · v{item.version_requerida}
                        </Badge>
                      )}
                    </div>
                    <div className="[&>article]:rounded-none [&>article]:border-0">
                      <NovedadCard novedad={item.novedad} sinEnlace />
                    </div>
                    <div className="flex flex-wrap items-center justify-between gap-2 border-t p-3">
                      {item.confirmado_at ? (
                        <p className="flex items-center gap-2 text-sm text-emerald-600 dark:text-emerald-400">
                          <CheckCircle /> Lectura confirmada ·{" "}
                          {dia(item.confirmado_at)} {hora(item.confirmado_at)}
                        </p>
                      ) : (
                        <>
                          <span className="text-sm text-amber-600 dark:text-amber-400">
                            Pendiente de lectura
                          </span>
                          {puedeConfirmar && (
                            <Button
                              disabled={confirmando !== null || !!error}
                              onClick={() => confirmar(item)}
                            >
                              {confirmando === item.novedad_id ? (
                                <CircleNotch className="animate-spin" />
                              ) : (
                                <CheckCircle />
                              )}{" "}
                              Confirmo que he leído
                            </Button>
                          )}
                        </>
                      )}
                    </div>
                  </div>
                ))}
            </div>
          )}
        </>
      ) : (
        <p className="text-sm text-muted-foreground">
          No existen novedades pendientes de recepción.
        </p>
      )}
    </section>
  )
}
