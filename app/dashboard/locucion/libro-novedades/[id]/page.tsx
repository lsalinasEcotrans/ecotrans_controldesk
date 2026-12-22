"use client"
import { useState } from "react"
import Link from "next/link"
import { useParams } from "next/navigation"
import useSWR from "swr"
import { ArrowLeft } from "@phosphor-icons/react"
import { Button } from "@/components/ui/button"
import { ChildrenLoader } from "@/components/children-loader"
import { useUser } from "@/components/user-provider"
import { consultarTurnos } from "../services/turnos-api"
import { LOCUCION_API } from "../hooks/use-novedades"
import { useTurnoActual } from "../hooks/use-turno-actual"
import { type Novedad } from "../novedades-types"
import NovedadCard from "../components/novedad-card"
import SeguimientoDialog from "../components/seguimiento-dialog"

export default function Page() {
  const { id } = useParams<{ id: string }>()
  const { user, hasPermiso } = useUser()
  const { data: turno, error: errorTurno } = useTurnoActual()
  const { data, error, isLoading, mutate } = useSWR<Novedad>(
    /^[1-9]\d*$/.test(id) ? `${LOCUCION_API}/novedades/${id}` : null,
    consultarTurnos,
    { refreshInterval: 15000, revalidateOnFocus: true }
  )
  const [seleccion, setSeleccion] = useState<{
    novedad: Novedad
    turnoId: number
  } | null>(null)
  const recepcionPendiente = turno?.recepcion?.completada !== true
  const puedeSeguir =
    hasPermiso("locucion.libro-novedades", "EJECUTAR") &&
    !errorTurno &&
    !error &&
    turno?.turno?.estado === "EN_CURSO" &&
    turno.participantes.some((p) => p.usuario_id === user?.id && p.activo) &&
    (data?.turno_origen_id === turno.turno.id ||
      hasPermiso("locucion.novedades-pendientes", "EJECUTAR"))
  const volver = hasPermiso("locucion.novedades-pendientes", "VER")
    ? "/dashboard/locucion/novedades-pendientes"
    : "/dashboard/locucion/libro-novedades"
  return (
    <main className="mx-auto max-w-4xl space-y-4 p-4 sm:p-6">
      <Button
        variant="ghost"
        nativeButton={false}
        render={<Link href={volver} />}
      >
        <ArrowLeft /> Volver
      </Button>
      <header>
        <h1 className="text-2xl font-semibold">Detalle de novedad</h1>
        <p className="text-sm text-muted-foreground">
          Registro original e historial de seguimientos.
        </p>
      </header>
      {puedeSeguir && recepcionPendiente && (
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-amber-500/30 bg-amber-500/10 p-3 text-sm">
          <span>
            Tienes lecturas pendientes. Los seguimientos críticos están
            disponibles.
          </span>
          <Button
            variant="outline"
            size="sm"
            nativeButton={false}
            render={
              <Link href="/dashboard/locucion/libro-novedades#recepcion" />
            }
          >
            Revisar recepción
          </Button>
        </div>
      )}
      {isLoading ? (
        <ChildrenLoader title="detalle de novedad" />
      ) : !data ? (
        <p role="alert" className="rounded-lg border p-4">
          {error?.message ?? "Novedad no encontrada"}
        </p>
      ) : (
        <NovedadCard
          novedad={data}
          compacto
          sinEnlace
          onSeguimiento={
            puedeSeguir &&
            (!recepcionPendiente || data.prioridad === "CRITICA") &&
            turno?.turno
              ? () => setSeleccion({ novedad: data, turnoId: turno.turno!.id })
              : undefined
          }
        />
      )}
      {seleccion && (
        <SeguimientoDialog
          novedad={seleccion.novedad}
          turnoId={seleccion.turnoId}
          recepcionPendiente={recepcionPendiente}
          vigente={!!puedeSeguir && turno?.turno?.id === seleccion.turnoId}
          cerrar={() => setSeleccion(null)}
          onSaved={mutate}
        />
      )}
    </main>
  )
}
