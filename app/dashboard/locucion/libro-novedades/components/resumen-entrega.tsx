"use client"
import Link from "next/link"
import { Badge } from "@/components/ui/badge"
import { ESTADOS, PRIORIDADES } from "../novedades-types"
import type { ResumenCierre } from "../entrega-types"

export default function ResumenEntrega({
  resumen,
  mostrarEnlaces = false,
}: {
  resumen: ResumenCierre
  mostrarEnlaces?: boolean
}) {
  const indicadores = [
    { label: "Participantes", valor: resumen.participantes.length },
    { label: "Novedades", valor: resumen.novedades },
    { label: "Informativas", valor: resumen.informativas },
    { label: "Resueltas", valor: resumen.resueltas },
    { label: "Pendientes originadas", valor: resumen.pendientes_originadas },
  ]
  return (
    <div className="space-y-4">
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
        {indicadores.map((i) => (
          <div className="rounded-lg border bg-muted/20 p-3" key={i.label}>
            <p className="text-xs text-muted-foreground">{i.label}</p>
            <p className="mt-1 text-xl font-semibold tabular-nums">{i.valor}</p>
          </div>
        ))}
      </div>
      <section className="space-y-2 rounded-lg border p-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="font-medium">Recepción de novedades</h3>
          <Badge variant="outline">
            {resumen.recepcion_completada} de {resumen.participantes.length}{" "}
            operadores
          </Badge>
        </div>
        {resumen.participantes
          .filter((p) => !p.recepcion.completada)
          .map((p) => (
            <div
              key={p.usuario_id}
              className="flex flex-wrap justify-between gap-2 text-sm text-amber-600 dark:text-amber-400"
            >
              <span>{p.nombre}</span>
              <span>
                {p.recepcion.confirmadas}/{p.recepcion.total} leídas
              </span>
            </div>
          ))}
        {resumen.recepcion_completada === resumen.participantes.length && (
          <p className="text-sm text-emerald-600 dark:text-emerald-400">
            {resumen.participantes.every((p) => p.recepcion.total === 0)
              ? "No hubo requerimientos de lectura."
              : "Todos los participantes completaron su recepción."}
          </p>
        )}
      </section>
      <section className="space-y-3 rounded-lg border p-3">
        <div className="flex items-center justify-between">
          <h3 className="font-medium">Pendientes para el siguiente turno</h3>
          <Badge variant="outline">{resumen.pendientes_traspaso.length}</Badge>
        </div>
        {resumen.pendientes_traspaso.length ? (
          <ul className="max-h-56 divide-y overflow-y-auto">
            {resumen.pendientes_traspaso.map((n) => (
              <li
                key={n.id}
                className="flex flex-wrap items-center justify-between gap-2 py-2"
              >
                <div className="min-w-0">
                  <p className="text-sm font-medium break-words">
                    {mostrarEnlaces ? (
                      <Link
                        href={`/dashboard/locucion/libro-novedades/${n.id}`}
                        className="hover:underline"
                      >
                        {n.asunto}
                      </Link>
                    ) : (
                      n.asunto
                    )}
                  </p>
                  <p className="text-xs text-muted-foreground">
                    {[
                      n.convenio_nombre,
                      PRIORIDADES[n.prioridad],
                      `Versión ${n.version}`,
                    ]
                      .filter(Boolean)
                      .join(" · ")}
                  </p>
                </div>
                {n.estado && (
                  <Badge
                    variant="outline"
                    className="text-amber-600 dark:text-amber-400"
                  >
                    {ESTADOS[n.estado]}
                  </Badge>
                )}
              </li>
            ))}
          </ul>
        ) : (
          <p className="text-sm text-muted-foreground">
            No hay novedades pendientes de seguimiento.
          </p>
        )}
      </section>
    </div>
  )
}
