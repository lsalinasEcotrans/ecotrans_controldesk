"use client"

import Link from "next/link"
import { useState } from "react"
import { format, isValid, parseISO } from "date-fns"
import { es } from "date-fns/locale"
import { ArrowLeft } from "@phosphor-icons/react"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { ChildrenLoader } from "@/components/children-loader"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import { useHistorialCargas } from "../hooks/use-historial-cargas"

const ruta = "/dashboard/cargas/gestion-cargas"
const estados: Record<string, string> = {
  PENDIENTE_ENVIO: "Pendiente de envío",
  ENVIANDO: "En envío",
  ENVIADA: "Enviada",
  PARCIAL: "Envío parcial",
  ERROR: "Con error",
}

function fechaCarga(valor: string) {
  const dia = parseISO(valor.slice(0, 10))
  return isValid(dia) ? format(dia, "d MMM yyyy", { locale: es }) : "—"
}

export default function HistorialCargasPage() {
  const [cursores, setCursores] = useState([0])
  const { data, error, isLoading } = useHistorialCargas(cursores.at(-1) ?? 0)
  const siguiente = data?.siguiente

  return (
    <div className="space-y-5 p-4 sm:p-6">
      <Button
        variant="ghost"
        size="sm"
        nativeButton={false}
        render={<Link href={ruta} />}
      >
        <ArrowLeft /> Volver a Gestión de cargas
      </Button>
      <header>
        <h1 className="text-2xl font-semibold">Historial de cargas</h1>
        <p className="text-sm text-muted-foreground">
          Consulta los envíos a Autocab o retoma una carga pendiente.
        </p>
      </header>
      {isLoading ? (
        <ChildrenLoader title="historial de cargas" />
      ) : error ? (
        <p role="alert" className="text-sm text-destructive">
          {error.message}
        </p>
      ) : !data?.cargas.length ? (
        <p className="rounded-xl border p-4 text-sm text-muted-foreground">
          Todavía no hay cargas guardadas.
        </p>
      ) : (
        <div className="rounded-xl border bg-card">
          <Table aria-label="Historial de cargas">
            <TableHeader className="bg-muted/40">
              <TableRow>
                <TableHead>Carga</TableHead>
                <TableHead>Modelo</TableHead>
                <TableHead>Archivo</TableHead>
                <TableHead>Formato</TableHead>
                <TableHead>Fecha de guardado</TableHead>
                <TableHead>Estado</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {data.cargas.map((carga) => (
                <TableRow key={carga.id}>
                  <TableCell>
                    <Link
                      className="font-medium underline underline-offset-4"
                      href={`${ruta}/${carga.modelo_id}/servicios/${carga.id}`}
                    >
                      Ver carga #{carga.id}
                    </Link>
                  </TableCell>
                  <TableCell>{carga.modelo}</TableCell>
                  <TableCell className="max-w-80 wrap-break-word whitespace-normal">
                    {carga.archivo}
                  </TableCell>
                  <TableCell>v{carga.version}</TableCell>
                  <TableCell>{fechaCarga(carga.created_at)}</TableCell>
                  <TableCell>
                    <Badge variant="outline">
                      {estados[carga.estado] ?? carga.estado}
                    </Badge>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      )}
      {(cursores.length > 1 || siguiente != null) && (
        <nav
          aria-label="Páginas del historial"
          className="flex items-center justify-end gap-2"
        >
          <Button
            variant="outline"
            size="sm"
            disabled={cursores.length === 1 || isLoading}
            onClick={() => setCursores((actual) => actual.slice(0, -1))}
          >
            Anterior
          </Button>
          <span className="text-sm text-muted-foreground">
            Página {cursores.length}
          </span>
          <Button
            variant="outline"
            size="sm"
            disabled={siguiente == null || isLoading}
            onClick={() => {
              if (siguiente != null)
                setCursores((actual) => [...actual, siguiente])
            }}
          >
            Siguiente
          </Button>
        </nav>
      )}
    </div>
  )
}
