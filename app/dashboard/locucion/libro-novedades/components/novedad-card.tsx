"use client"
import Link from "next/link"
import {
  Buildings,
  Car,
  User,
  MapPin,
  Calendar,
  WarningCircle,
  Desktop,
  ListChecks,
  Note,
  ChatCircle,
  Clock,
} from "@phosphor-icons/react"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { ESTADOS, PRIORIDADES, type Novedad } from "../novedades-types"
import { dia, hora } from "../turnos-types"

const iconos = {
  Buildings,
  Car,
  User,
  MapPin,
  Calendar,
  WarningCircle,
  Desktop,
  ListChecks,
  Note,
}
export function IconoCategoria({ icono }: { icono: string }) {
  const Icono = iconos[icono as keyof typeof iconos] ?? Note
  return <Icono className="size-4 shrink-0" />
}

export default function NovedadCard({
  novedad: n,
  onSeguimiento,
  compacto = false,
  sinEnlace = false,
  ahora,
  mostrarDetalle = false,
  destacarPrioridad = false,
}: {
  novedad: Novedad
  onSeguimiento?: () => void
  compacto?: boolean
  sinEnlace?: boolean
  ahora?: string
  mostrarDetalle?: boolean
  destacarPrioridad?: boolean
}) {
  const minutos = ahora
    ? Math.max(
        0,
        Math.floor((Date.parse(ahora) - Date.parse(n.created_at)) / 60000)
      )
    : null
  const antiguedad =
    minutos === null
      ? null
      : minutos >= 1440
        ? `${Math.floor(minutos / 1440)} d ${Math.floor((minutos % 1440) / 60)} h`
        : minutos >= 60
          ? `${Math.floor(minutos / 60)} h ${minutos % 60} min`
          : `${minutos} min`
  const tono =
    n.estado === "RESUELTA"
      ? "text-emerald-600 dark:text-emerald-400 border-emerald-500/30"
      : n.estado === "EN_GESTION"
        ? "text-blue-600 dark:text-blue-400 border-blue-500/30"
        : n.estado === "PENDIENTE"
          ? "text-amber-600 dark:text-amber-400 border-amber-500/30"
          : ""
  return (
    <article
      className={`min-w-0 space-y-3 rounded-xl border bg-card p-4 ${destacarPrioridad && n.prioridad === "CRITICA" ? "border-l-4 border-l-red-500" : destacarPrioridad && n.prioridad === "ALTA" ? "border-l-4 border-l-amber-500" : ""}`}
    >
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div className="min-w-0 space-y-1">
          <p className="flex items-center gap-2 text-xs text-muted-foreground">
            <IconoCategoria icono={n.icono} />
            {n.categoria} · {n.autor}
          </p>
          <h3 className="font-semibold break-words">
            {sinEnlace ? (
              n.asunto
            ) : (
              <Link
                className="hover:underline"
                href={`/dashboard/locucion/libro-novedades/${n.id}`}
              >
                {n.asunto}
              </Link>
            )}
          </h3>
        </div>
        <div className="flex flex-wrap gap-1.5">
          <Badge variant="outline" className={tono}>
            {n.estado ? ESTADOS[n.estado] : "Informativa"}
          </Badge>
          {n.prioridad !== "NORMAL" && (
            <Badge
              variant="outline"
              className={
                n.prioridad === "CRITICA"
                  ? "border-red-500/30 text-destructive"
                  : "border-amber-500/30 text-amber-600 dark:text-amber-400"
              }
            >
              {PRIORIDADES[n.prioridad]}
            </Badge>
          )}
        </div>
      </div>
      {compacto && (
        <p className="flex flex-wrap gap-2 text-xs text-muted-foreground">
          <Clock /> Turno {n.turno_nombre} · {dia(n.fecha_operacional)} ·{" "}
          {hora(n.created_at)}
        </p>
      )}
      {compacto && ahora && (
        <p className="text-xs text-muted-foreground">
          Antigüedad {antiguedad} · Última actualización {dia(n.updated_at)} ·{" "}
          {hora(n.updated_at)}
        </p>
      )}
      <p className="text-sm break-words whitespace-pre-wrap">{n.descripcion}</p>
      {(n.convenio_nombre ||
        n.conductor_nombre ||
        n.reserva_autocab ||
        n.moviles.length > 0) && (
        <div className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
          {n.convenio_nombre && (
            <Badge variant="outline">
              <Buildings /> {n.convenio_nombre}
            </Badge>
          )}
          {n.conductor_nombre && (
            <Badge variant="outline">
              <User /> {n.conductor_nombre}
            </Badge>
          )}
          {n.reserva_autocab && (
            <Badge variant="outline">Reserva #{n.reserva_autocab}</Badge>
          )}
          {n.moviles.map((m) => (
            <Badge key={m.id} variant="secondary">
              <Car /> {m.nombre}
            </Badge>
          ))}
        </div>
      )}
      {(n.seguimientos.length > 0 || onSeguimiento || mostrarDetalle) && (
        <div className="flex flex-wrap items-center justify-between gap-2 border-t pt-2">
          <details
            className="min-w-0 flex-1 text-sm"
            open={sinEnlace ? true : undefined}
          >
            <summary className="cursor-pointer text-muted-foreground select-none">
              {n.seguimientos.length}{" "}
              {n.seguimientos.length === 1 ? "seguimiento" : "seguimientos"}
            </summary>
            {n.seguimientos.length === 0 ? (
              <p className="pt-2 text-xs">Sin actualizaciones.</p>
            ) : (
              <ol className="mt-3 ml-1 space-y-3 border-l pl-3">
                {n.seguimientos.map((s) => (
                  <li key={s.id}>
                    <p className="text-xs font-medium">
                      {s.autor} · Turno {s.turno_nombre}
                    </p>
                    <p className="text-xs text-muted-foreground">
                      {dia(s.created_at)} · {hora(s.created_at)}
                      {s.estado_nuevo !== s.estado_anterior && s.estado_nuevo
                        ? ` · ${ESTADOS[s.estado_nuevo]}`
                        : ""}
                    </p>
                    <p className="mt-1 break-words whitespace-pre-wrap">
                      {s.descripcion}
                    </p>
                  </li>
                ))}
              </ol>
            )}
          </details>
          {mostrarDetalle && !sinEnlace && (
            <Button
              variant="ghost"
              size="sm"
              nativeButton={false}
              render={
                <Link href={`/dashboard/locucion/libro-novedades/${n.id}`} />
              }
            >
              Ver detalle
            </Button>
          )}
          {onSeguimiento && (
            <Button
              size="sm"
              variant={destacarPrioridad ? "default" : "outline"}
              onClick={onSeguimiento}
            >
              <ChatCircle />{" "}
              {mostrarDetalle ? "Comentar o actualizar" : "Agregar seguimiento"}
            </Button>
          )}
        </div>
      )}
    </article>
  )
}
