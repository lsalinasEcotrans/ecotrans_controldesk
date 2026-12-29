"use client"
import { useState } from "react"
import {
  CheckCircle,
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
  soloPendientes = false,
}: {
  turnoId: number
  puedeConfirmar: boolean
  soloPendientes?: boolean
}) {
  const { data, error, isLoading, mutate } = useRecepcion(turnoId)
  const [vista, setVista] = useState<{
    pendiente: boolean
    abierta: boolean
  } | null>(null)
  const [confirmando, setConfirmando] = useState<number | null>(null)
  const resumen = data?.resumen
  const pendiente = !!resumen?.pendientes
  const expandida =
    soloPendientes || (vista?.pendiente === pendiente && vista.abierta)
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
  return (
    <section
      id="recepcion"
      className={`space-y-3 rounded-xl border bg-card px-4 py-2 ${pendiente ? "border-amber-500/40" : ""}`}
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2 text-sm">
          {pendiente ? (
            <BookOpen className="text-amber-600" />
          ) : (
            <CheckCircle className="text-emerald-600" />
          )}
          <span className="font-medium">
            {pendiente
              ? `Por leer: ${data.resumen.pendientes}`
              : "Lecturas al día"}
          </span>
          {data.resumen.total > 0 && (
            <span className="text-xs text-muted-foreground">
              {data.resumen.confirmadas} de {data.resumen.total} confirmadas
            </span>
          )}
        </div>
        {!soloPendientes && data.resumen.total > 0 && (
          <Button
            variant={pendiente ? "default" : "ghost"}
            size="sm"
            aria-expanded={expandida}
            onClick={() => setVista({ pendiente, abierta: !expandida })}
          >
            {expandida
              ? "Ocultar lecturas"
              : pendiente
                ? "Leer y confirmar"
                : "Ver lecturas"}
            {expandida ? <CaretUp /> : <CaretDown />}
          </Button>
        )}
      </div>
      {error && (
        <p role="alert" className="text-xs text-amber-600">
          Conexión interrumpida. Se actualizará automáticamente.
        </p>
      )}
      {expandida && pendiente && (
        <p className="text-sm text-muted-foreground">
          Confirma cada lectura para continuar. Puedes registrar incidentes
          críticos mientras tanto.
        </p>
      )}
      {expandida && (
        <div className="space-y-3">
          {data.novedades
            .filter((item) => !soloPendientes || !item.confirmado_at)
            .sort(
              (a, b) => Number(!!a.confirmado_at) - Number(!!b.confirmado_at)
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
                          Confirmar lectura
                        </Button>
                      )}
                    </>
                  )}
                </div>
              </div>
            ))}
        </div>
      )}
    </section>
  )
}
