"use client"
import Link from "next/link"
import {
  CheckCircle,
  WarningCircle,
  Users,
  BookOpen,
  Note,
  ArrowRight,
} from "@phosphor-icons/react"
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
    {
      label: "Novedades del turno",
      valor: resumen.novedades,
      icono: Note,
      tono: "text-foreground",
    },
    {
      label: "Resueltas",
      valor: resumen.resueltas,
      icono: CheckCircle,
      tono: "text-emerald-600 dark:text-emerald-400",
    },
    {
      label: "Pendientes de este turno",
      valor: resumen.pendientes_originadas,
      icono: WarningCircle,
      tono: "text-amber-600 dark:text-amber-400",
    },
    {
      label: "Informativas",
      valor: resumen.informativas,
      icono: BookOpen,
      tono: "text-foreground",
    },
    {
      label: "Participantes",
      valor: resumen.participantes.length,
      icono: Users,
      tono: "text-foreground",
    },
    {
      label: "Pendientes a entregar",
      valor: resumen.pendientes_traspaso.length,
      icono: ArrowRight,
      tono: "text-amber-600 dark:text-amber-400",
    },
  ]
  return (
    <div className="space-y-4">
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
        {indicadores.map(({ label, valor, icono: Icono, tono }) => (
          <div className="rounded-xl border bg-card p-3" key={label}>
            <div className="flex items-start justify-between gap-1">
              <p className="text-xs text-muted-foreground">{label}</p>
              <Icono className={`size-4 shrink-0 ${tono}`} />
            </div>
            <p className={`mt-2 text-xl font-semibold tabular-nums ${tono}`}>
              {valor}
            </p>
          </div>
        ))}
      </div>
      <section className="space-y-2 rounded-lg border p-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="flex items-center gap-2 font-medium">
            <BookOpen className="text-muted-foreground" /> Lecturas del equipo
          </h3>
          <Badge variant="outline">
            {resumen.recepcion_completada} de {resumen.participantes.length}{" "}
            operadores
          </Badge>
        </div>
        <div
          role="progressbar"
          aria-label="Operadores con lecturas completadas"
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={
            resumen.participantes.length
              ? Math.round(
                  (100 * resumen.recepcion_completada) /
                    resumen.participantes.length
                )
              : 100
          }
          className="h-2 overflow-hidden rounded-full bg-muted"
        >
          <div
            className="h-full rounded-full bg-emerald-500"
            style={{
              width: `${resumen.participantes.length ? (100 * resumen.recepcion_completada) / resumen.participantes.length : 100}%`,
            }}
          />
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
          <h3 className="flex items-center gap-2 font-medium">
            <ArrowRight className="text-amber-600" /> Pendientes para el
            siguiente turno
          </h3>
          <Badge variant="outline">{resumen.pendientes_traspaso.length}</Badge>
        </div>
        {resumen.pendientes_traspaso.length ? (
          <ul className="divide-y">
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
                    className={
                      n.estado === "EN_GESTION"
                        ? "text-blue-600 dark:text-blue-400"
                        : "text-amber-600 dark:text-amber-400"
                    }
                  >
                    {ESTADOS[n.estado]}
                  </Badge>
                )}
              </li>
            ))}
          </ul>
        ) : (
          <p className="flex items-center gap-2 text-sm text-emerald-600 dark:text-emerald-400">
            <CheckCircle /> No hay novedades pendientes de seguimiento.
          </p>
        )}
      </section>
    </div>
  )
}
