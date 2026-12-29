"use client"
import { useState } from "react"
import {
  CaretDown,
  CaretRight,
  CheckCircle,
  Clock,
} from "@phosphor-icons/react"
import { Badge } from "@/components/ui/badge"
import { PRIORIDADES } from "../novedades-types"
import { dia, hora } from "../turnos-types"
import type { ParticipanteControl } from "../recepcion-types"

export default function TablaRecepcion({
  personas,
}: {
  personas: ParticipanteControl[]
}) {
  const [abiertos, setAbiertos] = useState<number[]>([])
  return (
    <section className="overflow-hidden rounded-xl border bg-card">
      <div className="overflow-x-auto">
        <table className="w-full text-left text-sm">
          <thead className="border-b bg-muted/20 text-muted-foreground">
            <tr>
              <th className="p-3">Operador</th>
              <th className="p-3">Progreso de lecturas</th>
              <th className="p-3 text-center">Por leer</th>
              <th className="p-3">Recepción</th>
              <th className="p-3">Última lectura</th>
            </tr>
          </thead>
          <tbody>
            {personas.map((p) => (
              <OperadorRecepcion
                key={p.usuario_id}
                persona={p}
                abierto={abiertos.includes(p.usuario_id)}
                cambiar={() =>
                  setAbiertos((ids) =>
                    ids.includes(p.usuario_id)
                      ? ids.filter((id) => id !== p.usuario_id)
                      : [...ids, p.usuario_id]
                  )
                }
              />
            ))}
          </tbody>
        </table>
      </div>
      {!personas.length && (
        <p className="p-6 text-center text-sm text-muted-foreground">
          Todavía no hay participantes.
        </p>
      )}
    </section>
  )
}

function OperadorRecepcion({
  persona: p,
  abierto,
  cambiar,
}: {
  persona: ParticipanteControl
  abierto: boolean
  cambiar: () => void
}) {
  const anteriores = p.historial.filter(
    (l) =>
      l.confirmado_at &&
      !p.novedades.some(
        (n) =>
          n.novedad_id === l.novedad_id &&
          n.version_requerida === l.version_requerida
      )
  )
  return (
    <>
      <tr
        className={`border-b transition-colors ${!p.completada ? "bg-amber-500/5" : ""}`}
      >
        <td className="p-3">
          <button
            type="button"
            className="flex w-full items-center gap-2 rounded-md text-left hover:text-primary focus-visible:ring-2 focus-visible:ring-ring"
            aria-expanded={abierto}
            onClick={cambiar}
          >
            {abierto ? (
              <CaretDown className="shrink-0" />
            ) : (
              <CaretRight className="shrink-0" />
            )}
            <span className="grid size-9 shrink-0 place-items-center rounded-full bg-muted font-semibold">
              {p.nombre.slice(0, 1).toUpperCase()}
            </span>
            <span className="min-w-0">
              <span className="font-medium">{p.nombre}</span>
              <span className="block text-xs text-muted-foreground">
                {p.activo ? "Participando" : "Salida registrada"}
              </span>
              <span className="block text-xs text-primary">
                {abierto ? "Ocultar lecturas" : "Ver lecturas"}
              </span>
            </span>
          </button>
        </td>
        <td className="min-w-32 p-3">
          <div className="flex items-center justify-between gap-2 text-xs tabular-nums">
            <span className="font-medium">
              {p.confirmadas} de {p.total}
            </span>
            <span className="text-muted-foreground">
              {p.total ? Math.round((p.confirmadas / p.total) * 100) : 100}%
            </span>
          </div>
          <div
            role="progressbar"
            aria-label={`Progreso de lectura de ${p.nombre}`}
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={
              p.total ? Math.round((p.confirmadas / p.total) * 100) : 100
            }
            className="mt-2 h-1.5 overflow-hidden rounded-full bg-muted"
          >
            <div
              className="h-full rounded-full bg-emerald-500"
              style={{
                width: `${p.total ? (p.confirmadas / p.total) * 100 : 100}%`,
              }}
            />
          </div>
        </td>
        <td className="p-3 text-center tabular-nums">
          <span
            className={
              p.total > p.confirmadas
                ? "font-semibold text-amber-600 dark:text-amber-400"
                : "text-muted-foreground"
            }
          >
            {p.total - p.confirmadas}
          </span>
        </td>
        <td className="p-3">
          <Badge
            variant="outline"
            className={
              p.completada
                ? "text-emerald-600 dark:text-emerald-400"
                : "text-amber-600 dark:text-amber-400"
            }
          >
            {!p.total
              ? "Sin requerimientos"
              : p.completada
                ? "Completada"
                : "Pendiente"}
          </Badge>
        </td>
        <td className="p-3 text-sm text-muted-foreground">
          {p.ultima_lectura
            ? `${dia(p.ultima_lectura)} · ${hora(p.ultima_lectura)}`
            : "—"}
        </td>
      </tr>
      {abierto && (
        <tr className="border-b">
          <td colSpan={5} className="bg-muted/20 p-4">
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
              <h3 className="font-medium">Lecturas de {p.nombre}</h3>
              <Badge variant="outline">
                {p.total - p.confirmadas} pendientes
              </Badge>
            </div>
            <div className="divide-y rounded-lg border bg-card">
              {!p.novedades.length && (
                <p className="p-3 text-sm text-muted-foreground">
                  Sin requerimientos de lectura.
                </p>
              )}
              {[...p.novedades]
                .sort(
                  (a, b) =>
                    Number(!!a.confirmado_at) - Number(!!b.confirmado_at)
                )
                .map((n) => (
                  <div
                    className={`flex flex-wrap items-center justify-between gap-2 p-3 ${!n.confirmado_at ? "bg-amber-500/5" : ""}`}
                    key={n.novedad_id}
                  >
                    <div>
                      <p className="font-medium">{n.asunto}</p>
                      <p className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
                        Versión {n.version_requerida}
                        {n.prioridad !== "NORMAL" && (
                          <Badge
                            variant="outline"
                            className={
                              n.prioridad === "CRITICA"
                                ? "text-red-600 dark:text-red-400"
                                : "text-amber-600 dark:text-amber-400"
                            }
                          >
                            {PRIORIDADES[n.prioridad]}
                          </Badge>
                        )}
                      </p>
                    </div>
                    {n.confirmado_at ? (
                      <p className="flex items-center gap-2 text-xs text-emerald-600 dark:text-emerald-400">
                        <CheckCircle /> Confirmada ·{dia(n.confirmado_at)} ·{" "}
                        {hora(n.confirmado_at)}
                      </p>
                    ) : (
                      <Badge
                        variant="outline"
                        className="text-amber-600 dark:text-amber-400"
                      >
                        <Clock /> Por confirmar
                      </Badge>
                    )}
                  </div>
                ))}
            </div>
            {!!anteriores.length && (
              <details className="mt-3 text-sm text-muted-foreground">
                <summary className="cursor-pointer">
                  Lecturas de versiones anteriores ({anteriores.length})
                </summary>
                <ul className="mt-2 space-y-1">
                  {anteriores.map((l) => (
                    <li key={`${l.novedad_id}-${l.version_requerida}`}>
                      {p.novedades.find((n) => n.novedad_id === l.novedad_id)
                        ?.asunto ?? `Novedad #${l.novedad_id}`}{" "}
                      · versión {l.version_requerida} · {dia(l.confirmado_at!)}{" "}
                      {hora(l.confirmado_at!)}
                    </li>
                  ))}
                </ul>
              </details>
            )}
          </td>
        </tr>
      )}
    </>
  )
}
