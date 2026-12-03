"use client"

import Link from "next/link"
import { useState } from "react"
import { useParams } from "next/navigation"

import {
  ArrowLeft,
  Database,
  Plus,
  UploadSimple,
  MagnifyingGlass,
  Users,
  WarningCircle,
} from "@phosphor-icons/react"

import { useUser } from "@/components/user-provider"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Input } from "@/components/ui/input"
import { ChildrenLoader } from "@/components/children-loader"

import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs"

import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"

import { useModelosCarga } from "@/app/dashboard/sistema/modelos-carga/hooks/use-modelos-carga"

const RECURSO = "cargas.gestion-cargas"
const RUTA_BASE = "/dashboard/cargas/gestion-cargas"

const COLUMNAS = ["RUT", "Pasajero", "Teléfono", "Grupo", "Estado"]

export default function PasajerosPage() {
  const { hasPermiso } = useUser()
  const puedeEjecutar = hasPermiso(RECURSO, "EJECUTAR")

  const params = useParams<{ modeloId: string }>()
  const modeloId = Number(params.modeloId)

  // Consulta real de modelos de carga
  const { modelos, isLoading, error } = useModelosCarga()

  const modelo = modelos.find((item) => item.id === modeloId)

  // Filtros
  const [busqueda, setBusqueda] = useState("")
  const [estado, setEstado] = useState<"activos" | "inactivos">("activos")

  // Validar identificador
  const modeloIdValido = Number.isSafeInteger(modeloId) && modeloId > 0

  // Estado de carga
  if (isLoading && modeloIdValido) {
    return (
      <div className="space-y-6 p-6">
        <ChildrenLoader />
      </div>
    )
  }

  // Validaciones
  const mensajeError = !modeloIdValido
    ? "El identificador del modelo no es válido."
    : error
      ? error.message || "No se pudo cargar el modelo."
      : !modelo
        ? "El modelo de carga no existe."
        : !modelo.activo
          ? "El modelo de carga está inactivo."
          : modelo.tipo !== "persistente"
            ? "Este modelo no permite gestionar pasajeros."
            : null

  if (mensajeError || !modelo) {
    return (
      <div className="space-y-4 p-6">
        <div className="flex items-center gap-2 text-destructive">
          <WarningCircle className="size-5" />

          <p className="text-sm">{mensajeError}</p>
        </div>

        <Button
          variant="outline"
          nativeButton={false}
          render={<Link href={RUTA_BASE} />}
        >
          <ArrowLeft className="size-4" />
          Volver a gestión de cargas
        </Button>
      </div>
    )
  }

  return (
    <div className="space-y-6 p-6">
      {/* ENCABEZADO */}
      <div className="flex items-center gap-3">
        <Button
          variant="outline"
          size="icon"
          nativeButton={false}
          aria-label="Volver a gestión de cargas"
          render={<Link href={RUTA_BASE} />}
        >
          <ArrowLeft className="size-4" />
        </Button>

        <div>
          <h1 className="text-2xl font-semibold">Gestión de pasajeros</h1>

          <p className="text-sm text-muted-foreground">
            Administra los pasajeros asociados al modelo de carga.
          </p>
        </div>
      </div>

      {/* INFORMACIÓN DEL MODELO */}
      <div className="rounded-xl border bg-card p-4">
        <div className="flex items-center justify-between gap-4">
          <div className="flex min-w-0 items-center gap-4">
            <div className="flex size-12 shrink-0 items-center justify-center rounded-lg bg-muted">
              <Database className="size-6 text-muted-foreground" />
            </div>

            <div className="min-w-0 space-y-1">
              <p className="text-xs text-muted-foreground">Modelo de carga</p>

              <h2 className="text-lg font-semibold">{modelo.nombre}</h2>

              <p className="text-sm text-muted-foreground">
                {[modelo.convenio_account_code, modelo.convenio_nombre]
                  .filter(Boolean)
                  .join(" — ") || "Sin convenio"}
              </p>
            </div>
          </div>

          <Badge variant="default">Activo</Badge>
        </div>
      </div>

      {/* BUSCADOR Y ACCIONES */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="relative w-full max-w-sm">
          <MagnifyingGlass className="absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />

          <Input
            placeholder="Buscar por nombre, RUT o teléfono..."
            value={busqueda}
            onChange={(e) => setBusqueda(e.target.value)}
            className="pl-9"
          />
        </div>

        {puedeEjecutar && (
          <div className="flex flex-wrap items-center gap-2">
            <Button variant="outline" disabled>
              <UploadSimple className="size-4" />
              Cargar Excel
            </Button>

            <Button
              nativeButton={false}
              render={
                <Link href={`${RUTA_BASE}/${modeloId}/pasajeros/nuevo`} />
              }
            >
              <Plus className="size-4" />
              Nuevo pasajero
            </Button>
          </div>
        )}
      </div>

      {/* FILTRO DE ESTADO */}
      <Tabs
        value={estado}
        onValueChange={(value) => {
          if (value === "activos" || value === "inactivos") {
            setEstado(value)
          }
        }}
      >
        <TabsList>
          <TabsTrigger value="activos">Activos</TabsTrigger>

          <TabsTrigger value="inactivos">Inactivos</TabsTrigger>
        </TabsList>
      </Tabs>

      {/* TABLA DE PASAJEROS */}
      <div className="overflow-x-auto rounded-xl border bg-card text-card-foreground shadow-sm">
        <Table aria-label="Listado de pasajeros">
          <TableHeader className="bg-muted/40">
            <TableRow className="hover:bg-transparent">
              {COLUMNAS.map((columna) => (
                <TableHead
                  key={columna}
                  scope="col"
                  className="h-11 px-4 text-xs text-muted-foreground"
                >
                  {columna}
                </TableHead>
              ))}
            </TableRow>
          </TableHeader>

          <TableBody>
            <TableRow>
              <TableCell
                colSpan={COLUMNAS.length}
                className="px-4 py-12 text-center"
              >
                <div className="flex flex-col items-center gap-2">
                  <Users className="size-8 text-muted-foreground" />

                  <p className="text-sm font-medium">Listado de pasajeros</p>

                  <p className="text-xs text-muted-foreground">
                    Consulta de pasajeros pendiente de conectar.
                  </p>
                </div>
              </TableCell>
            </TableRow>
          </TableBody>
        </Table>
      </div>
    </div>
  )
}
