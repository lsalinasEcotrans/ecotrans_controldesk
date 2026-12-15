"use client"

import Link from "next/link"
import { useParams } from "next/navigation"
import { ArrowLeft } from "@phosphor-icons/react"

import { ChildrenLoader } from "@/components/children-loader"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import { useCargasPendientes } from "../../../hooks/use-cargas-pendientes"

const rutaModelos = "/dashboard/cargas/gestion-cargas"

export default function CargasPendientesPage() {
  const { modeloId } = useParams<{ modeloId: string }>()
  const { data, error, isLoading } = useCargasPendientes(modeloId)

  return (
    <div className="space-y-6 p-6">
      <Link
        href={rutaModelos}
        className="inline-flex items-center gap-2 text-sm hover:underline"
      >
        <ArrowLeft /> Volver a Gestión de cargas
      </Link>
      <div>
        <h1 className="text-2xl font-semibold">Cargas pendientes</h1>
        <p className="text-sm text-muted-foreground">
          Retoma una carga guardada con servicios pendientes de envío a Autocab.
        </p>
      </div>
      {isLoading ? (
        <ChildrenLoader title="cargas pendientes" />
      ) : error ? (
        <p role="alert" className="text-sm text-destructive">
          {error.message}
        </p>
      ) : !data?.length ? (
        <p className="text-sm text-muted-foreground">
          Este modelo no tiene cargas pendientes.
        </p>
      ) : (
        <div className="rounded-lg border">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Carga</TableHead>
                <TableHead>Archivo</TableHead>
                <TableHead>Versión</TableHead>
                <TableHead>Servicios pendientes</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {data.map((carga) => (
                <TableRow key={carga.id}>
                  <TableCell>
                    <Link
                      href={`${rutaModelos}/${modeloId}/servicios/${carga.id}`}
                      className="font-medium underline underline-offset-4"
                    >
                      Ver carga #{carga.id}
                    </Link>
                  </TableCell>
                  <TableCell>{carga.archivo}</TableCell>
                  <TableCell>{carga.version}</TableCell>
                  <TableCell>{carga.servicios_pendientes}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      )}
    </div>
  )
}
