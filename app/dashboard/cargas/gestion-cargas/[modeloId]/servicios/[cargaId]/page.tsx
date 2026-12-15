"use client"

import Link from "next/link"
import { useEffect, useState } from "react"
import { useParams, usePathname, useRouter } from "next/navigation"
import useSWR from "swr"
import { ArrowLeft, Code, PaperPlaneTilt } from "@phosphor-icons/react"
import { useUser } from "@/components/user-provider"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { ChildrenLoader } from "@/components/children-loader"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import {
  consultarResumenServicios,
  type ResumenCargaServicios,
} from "../../../services/servicios-api"

function direccion(valor: unknown) {
  if (typeof valor === "string") return valor
  if (
    valor &&
    typeof valor === "object" &&
    "direccion" in valor &&
    typeof valor.direccion === "string"
  ) {
    return valor.direccion
  }
  return "—"
}

export default function ResumenServiciosPage() {
  const { modeloId, cargaId } = useParams<{
    modeloId: string
    cargaId: string
  }>()
  const { hasPermiso, loading } = useUser()
  const pathname = usePathname()
  const router = useRouter()
  const puedeVer = hasPermiso("cargas.gestion-cargas", "VER")
  const puedeEjecutar = hasPermiso("cargas.gestion-cargas", "EJECUTAR")
  const [servicioJson, setServicioJson] = useState<
    ResumenCargaServicios["servicios"][number] | null
  >(null)
  const { data, error, isLoading } = useSWR(
    !loading && puedeVer ? ["resumen-carga", modeloId, cargaId] : null,
    () => consultarResumenServicios(modeloId, cargaId)
  )

  useEffect(() => {
    if (!loading && !puedeVer) {
      router.replace(
        `/dashboard/sin-acceso?from=${encodeURIComponent(pathname)}`
      )
    }
  }, [loading, puedeVer, pathname, router])

  if (loading || isLoading) return <ChildrenLoader title="resumen de carga" />
  if (!puedeVer) return null
  if (error || !data)
    return (
      <p className="p-6 text-sm text-destructive" role="alert">
        {error?.message ?? "No se encontró la carga."}
      </p>
    )

  const total = data.servicios.reduce(
    (suma, servicio) => suma + servicio.pasajeros.length,
    0
  )

  return (
    <div className="space-y-5 p-6">
      <header className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-start gap-3">
          <Button
            variant="outline"
            size="icon"
            nativeButton={false}
            render={<Link href="/dashboard/cargas/gestion-cargas" />}
            aria-label="Volver a Gestión de cargas"
          >
            <ArrowLeft />
          </Button>
          <div>
            <h1 className="text-2xl font-semibold">Resumen de la carga</h1>
            <p className="text-sm text-muted-foreground">
              {data.modelo} · Formato v{data.version} · {data.archivo}
            </p>
          </div>
        </div>
        <Badge variant="secondary">
          {data.estado === "PENDIENTE_ENVIO"
            ? "Pendiente de envío"
            : data.estado}
        </Badge>
      </header>
      <p className="text-sm font-medium">
        {data.servicios.length} servicios · {total} pasajeros
      </p>
      {data.servicios.map((servicio) => (
        <section
          key={servicio.orden}
          className="space-y-3 rounded-lg border bg-card p-4"
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="font-semibold">
              {servicio.grupo
                ? `Grupo ${servicio.grupo}`
                : `Servicio ${servicio.orden}`}{" "}
              · {servicio.pasajeros.length} pasajeros
            </h2>
            <Button
              size="sm"
              variant="outline"
              onClick={() => setServicioJson(servicio)}
            >
              <Code aria-hidden="true" /> Ver JSON
            </Button>
          </div>
          <ol className="divide-y">
            {servicio.pasajeros.map((pasajero, indice) => (
              <li key={pasajero.fila} className="space-y-1 py-2 text-sm">
                <p className="font-medium">
                  {indice + 1}.{" "}
                  {pasajero.nombre || `Pasajero de fila ${pasajero.fila}`}
                </p>
                <p className="text-muted-foreground">
                  {direccion(pasajero.origen)} → {direccion(pasajero.destino)}
                </p>
                {(pasajero.fecha || pasajero.hora) && (
                  <p className="text-muted-foreground">
                    {pasajero.fecha} {pasajero.hora}
                  </p>
                )}
              </li>
            ))}
          </ol>
        </section>
      ))}
      <Dialog
        open={servicioJson !== null}
        onOpenChange={(open) => {
          if (!open) setServicioJson(null)
        }}
      >
        <DialogContent className="min-w-0 sm:max-w-3xl">
          <DialogHeader>
            <DialogTitle>
              {servicioJson?.grupo
                ? `JSON del grupo ${servicioJson.grupo}`
                : `JSON del servicio ${servicioJson?.orden ?? ""}`}
            </DialogTitle>
            <DialogDescription>
              {servicioJson?.autocab
                ? "Vista previa del cuerpo de creación en Autocab."
                : "El cuerpo de creación aún no está disponible."}
            </DialogDescription>
          </DialogHeader>
          {servicioJson?.autocab ? (
            <pre
              tabIndex={0}
              aria-label="JSON para Autocab"
              className="max-h-[55vh] min-w-0 overflow-auto rounded-lg border bg-muted/40 p-4 text-xs"
            >
              {JSON.stringify(servicioJson.autocab, null, 2)}
            </pre>
          ) : (
            servicioJson && (
              <p role="status" className="text-sm text-muted-foreground">
                {servicioJson.error_autocab ??
                  "No se pudo preparar el JSON para Autocab."}
              </p>
            )
          )}
        </DialogContent>
      </Dialog>
      {puedeEjecutar && (
        <div className="flex flex-wrap items-center gap-3">
          <Button disabled>
            <PaperPlaneTilt /> Enviar a Autocab
          </Button>
          <p className="text-sm text-muted-foreground">
            El envío se habilitará cuando se confirme el formato final de
            creación de reservas agrupadas.
          </p>
        </div>
      )}
    </div>
  )
}
