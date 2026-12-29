"use client"

import { useState } from "react"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import Link from "next/link"
import { useParams } from "next/navigation"
import { ArrowLeft, CaretRight } from "@phosphor-icons/react"
import { ChildrenLoader } from "@/components/children-loader"
import {
  useGestionVales,
  useHistorialVales,
} from "../../hooks/use-gestion-vales"

export default function PendientesVales() {
  const { clienteId } = useParams<{ clienteId: string }>()
  const { data, error, isLoading } = useHistorialVales(clienteId)
  const { data: clientes } = useGestionVales()
  const cliente = clientes?.find((c) => String(c.id) === clienteId)
  const [filtro, setFiltro] = useState("Todas")
  const visibles = data?.filter(
    (c) =>
      filtro === "Todas" ||
      (filtro === "Enviadas"
        ? c.enviados === c.cantidad
        : c.enviados < c.cantidad)
  )
  return (
    <main className="space-y-4 p-4 sm:p-6">
      <Link
        className="inline-flex items-center gap-2 text-sm"
        href="/dashboard/cargas/gestion-vales"
      >
        <ArrowLeft /> Gestión de vales
      </Link>
      <h1 className="text-2xl font-semibold">Historial de cargas</h1>
      <p className="text-muted-foreground">{cliente?.convenio_nombre}</p>
      <div
        className="flex flex-wrap gap-2"
        role="group"
        aria-label="Filtrar cargas"
      >
        {["Todas", "Pendientes", "Enviadas"].map((nombre) => (
          <Button
            key={nombre}
            size="sm"
            variant={nombre === filtro ? "secondary" : "outline"}
            aria-pressed={nombre === filtro}
            onClick={() => setFiltro(nombre)}
          >
            {nombre}
          </Button>
        ))}
      </div>
      {isLoading ? (
        <ChildrenLoader title="historial de cargas" />
      ) : error ? (
        <p role="alert">{error.message}</p>
      ) : !visibles?.length ? (
        <p>No hay historial de cargas de envío.</p>
      ) : (
        <div className="divide-y rounded-xl border bg-card">
          {visibles.map((c) => (
            <Link
              key={c.id}
              href={`/dashboard/cargas/gestion-vales/${clienteId}/cargas/${c.id}`}
              className="flex flex-wrap items-center gap-3 p-4 hover:bg-muted/40"
            >
              <div className="min-w-0 flex-1">
                <h2 className="font-medium break-words">
                  #{c.id} · {c.archivo}
                </h2>
                <p className="text-sm text-muted-foreground">
                  {c.created_at.slice(0, 10)} · {c.enviados} de {c.cantidad}{" "}
                  enviados
                </p>
              </div>
              <Badge
                variant="outline"
                className={
                  c.enviados === c.cantidad
                    ? "text-emerald-600 dark:text-emerald-400"
                    : "text-amber-700 dark:text-amber-400"
                }
              >
                {c.enviados === c.cantidad
                  ? "Enviada"
                  : c.enviados
                    ? "Parcial"
                    : "Pendiente"}
              </Badge>
              <CaretRight />
            </Link>
          ))}
        </div>
      )}
    </main>
  )
}
