"use client"
import { useState } from "react"
import { CaretDown, CaretRight, CheckCircle } from "@phosphor-icons/react"
import { Badge } from "@/components/ui/badge"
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
              <th className="p-3 text-center">Novedades</th>
              <th className="p-3 text-center">Confirmadas</th>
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
      <tr className="border-b">
        <td className="p-3">
          <button
            type="button"
            className="flex items-center gap-2 text-left"
            aria-expanded={abierto}
            onClick={cambiar}
          >
            {abierto ? (
              <CaretDown className="shrink-0" />
            ) : (
              <CaretRight className="shrink-0" />
            )}
            <span>
              <span className="font-medium">{p.nombre}</span>
              <span className="block text-xs text-muted-foreground">
                {p.activo ? "Participando" : "Salida registrada"}
              </span>
            </span>
          </button>
        </td>
        <td className="p-3 text-center tabular-nums">{p.total}</td>
        <td className="p-3 text-center tabular-nums">{p.confirmadas}</td>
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
            <div className="divide-y rounded-lg border bg-card">
              {!p.novedades.length && (
                <p className="p-3 text-sm text-muted-foreground">
                  Sin requerimientos de lectura.
                </p>
              )}
              {p.novedades.map((n) => (
                <div
                  className="flex flex-wrap items-center justify-between gap-2 p-3"
                  key={n.novedad_id}
                >
                  <div>
                    <p className="font-medium">{n.asunto}</p>
                    <p className="text-xs text-muted-foreground">
                      Versión {n.version_requerida}
                    </p>
                  </div>
                  {n.confirmado_at ? (
                    <p className="flex items-center gap-2 text-xs text-emerald-600 dark:text-emerald-400">
                      <CheckCircle />
                      {dia(n.confirmado_at)} · {hora(n.confirmado_at)}
                    </p>
                  ) : (
                    <Badge variant="outline" className="text-amber-600">
                      Por confirmar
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
