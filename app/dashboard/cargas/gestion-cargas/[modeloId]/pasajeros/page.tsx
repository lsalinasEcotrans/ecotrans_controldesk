"use client"

import Link from "next/link"
import { useEffect, useState } from "react"
import { useParams, usePathname, useRouter } from "next/navigation"

import {
  ArrowLeft,
  Database,
  Plus,
  PencilSimple,
  Trash,
  Power,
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

import {
  ContextMenu,
  ContextMenuContent,
  ContextMenuItem,
  ContextMenuTrigger,
} from "@/components/ui/context-menu"
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog"
import { notify } from "@/lib/toast"
import { useActualizarPasajeros, usePasajeros } from "../../hooks/use-pasajeros"
import {
  consultarPasajeros,
  rutaApiPasajeros,
  type Pasajero,
} from "../../services/pasajeros-api"

const RECURSO = "cargas.gestion-cargas"
const RUTA_BASE = "/dashboard/cargas/gestion-cargas"

const COLUMNAS = [
  "RUT",
  "Pasajero",
  "Teléfono",
  "Grupo",
  "Origen",
  "Destino",
  "Estado",
]

export default function PasajerosPage() {
  const { hasPermiso, loading } = useUser()
  const puedeVer = hasPermiso(RECURSO, "VER")
  const puedeEjecutar = hasPermiso(RECURSO, "EJECUTAR")
  const router = useRouter()
  const pathname = usePathname()
  const { modeloId: parametro } = useParams<{ modeloId: string }>()
  const modeloId = Number(parametro)
  const modeloIdValido = Number.isSafeInteger(modeloId) && modeloId > 0
  const [busqueda, setBusqueda] = useState("")
  const [estado, setEstado] = useState<"activos" | "inactivos">("activos")
  const [offset, setOffset] = useState(0)
  const [pendiente, setPendiente] = useState<Pasajero | null>(null)
  const [cambiandoEstado, setCambiandoEstado] = useState(false)
  const { data, isLoading, error } = usePasajeros(
    modeloId,
    estado === "activos",
    busqueda.trim(),
    offset,
    modeloIdValido && !loading && puedeVer
  )
  const actualizar = useActualizarPasajeros(modeloId)

  useEffect(() => {
    if (!loading && !puedeVer) {
      router.replace(
        `/dashboard/sin-acceso?from=${encodeURIComponent(pathname)}`
      )
    }
  }, [loading, puedeVer, router, pathname])

  if (loading || !puedeVer) return null

  const reactivar = pendiente?.activo === false

  async function cambiarEstado() {
    if (!pendiente || !puedeEjecutar || cambiandoEstado) return
    setCambiandoEstado(true)
    try {
      const respuesta = await consultarPasajeros<{ mensaje: string }>(
        `${rutaApiPasajeros(modeloId)}/${pendiente.id}`,
        {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ activo: reactivar }),
        }
      )
      setPendiente(null)
      if (data?.pasajeros.length === 1 && offset > 0)
        setOffset(Math.max(0, offset - data.limit))
      await actualizar(pendiente.id)
      notify.success(respuesta.mensaje)
    } catch (error) {
      notify.error(
        error instanceof Error
          ? error.message
          : "No se pudo cambiar el estado del pasajero."
      )
    } finally {
      setCambiandoEstado(false)
    }
  }

  const mensajeError = !modeloIdValido
    ? "El identificador del modelo no es válido."
    : error?.message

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

              <h2 className="text-lg font-semibold">
                {data?.modelo_nombre ??
                  (isLoading ? "Cargando…" : `Modelo ${parametro}`)}
              </h2>
            </div>
          </div>

          {data && <Badge variant="default">Activo</Badge>}
        </div>
      </div>

      {/* BUSCADOR Y ACCIONES */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="relative w-full max-w-sm">
          <MagnifyingGlass className="absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />

          <Input
            placeholder="Buscar por nombre, RUT o teléfono..."
            value={busqueda}
            maxLength={150}
            onChange={(e) => {
              setBusqueda(e.target.value)
              setOffset(0)
            }}
            className="pl-9"
          />
        </div>

        {puedeEjecutar && data && (
          <div className="flex flex-wrap items-center gap-2">
            <Button
              variant="outline"
              nativeButton={false}
              render={<Link href={`${RUTA_BASE}/${modeloId}/pasajeros/importar`} />}
            >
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
            setOffset(0)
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
            {isLoading || mensajeError || !data?.pasajeros.length ? (
              <TableRow>
                <TableCell
                  colSpan={COLUMNAS.length}
                  className="px-4 py-12 text-center"
                >
                  {isLoading ? (
                    <ChildrenLoader />
                  ) : (
                    <div className="flex flex-col items-center gap-2">
                      {mensajeError ? (
                        <WarningCircle className="size-6 text-destructive" />
                      ) : (
                        <Users className="size-6 text-muted-foreground" />
                      )}
                      <p
                        role={mensajeError ? "alert" : "status"}
                        className="text-sm"
                      >
                        {mensajeError ??
                          `No hay pasajeros ${estado} para mostrar.`}
                      </p>
                    </div>
                  )}
                </TableCell>
              </TableRow>
            ) : (
              data.pasajeros.map((pasajero) => {
                const datos = pasajero.datos
                const celdas = (
                  <>
                    <TableCell>
                      {(typeof datos.rut === "string" && datos.rut) || "—"}
                    </TableCell>
                    <TableCell className="font-medium">
                      {(typeof datos.pasajero === "string" && datos.pasajero) ||
                        "—"}
                    </TableCell>
                    <TableCell>
                      {(typeof datos.telefono === "string" && datos.telefono) ||
                        "—"}
                    </TableCell>
                    <TableCell>
                      {(typeof datos.grupo === "string" && datos.grupo) || "—"}
                    </TableCell>
                    <TableCell className="max-w-63 text-xs font-normal wrap-break-word whitespace-normal">
                      {(typeof datos.origen === "object" &&
                        datos.origen?.direccion) ||
                        "—"}
                    </TableCell>

                    <TableCell className="max-w-63 text-xs font-normal wrap-break-word whitespace-normal">
                      {(typeof datos.destino === "object" &&
                        datos.destino?.direccion) ||
                        "—"}
                    </TableCell>
                    <TableCell>
                      <Badge
                        variant={pasajero.activo ? "default" : "secondary"}
                      >
                        {pasajero.activo ? "Activo" : "Inactivo"}
                      </Badge>
                    </TableCell>
                  </>
                )
                if (!puedeEjecutar)
                  return <TableRow key={pasajero.id}>{celdas}</TableRow>
                return (
                  <ContextMenu key={pasajero.id}>
                    <ContextMenuTrigger render={<TableRow />}>
                      {celdas}
                    </ContextMenuTrigger>
                    <ContextMenuContent>
                      <ContextMenuItem
                        render={
                          <Link
                            href={`${RUTA_BASE}/${modeloId}/pasajeros/${pasajero.id}/editar`}
                          />
                        }
                      >
                        <PencilSimple /> Editar
                      </ContextMenuItem>
                      <ContextMenuItem
                        onClick={() => setPendiente(pasajero)}
                        className="text-destructive"
                      >
                        {pasajero.activo ? (
                          <>
                            <Trash /> Desactivar
                          </>
                        ) : (
                          <>
                            <Power /> Reactivar
                          </>
                        )}
                      </ContextMenuItem>
                    </ContextMenuContent>
                  </ContextMenu>
                )
              })
            )}
          </TableBody>
        </Table>
      </div>
      {data && data.total > data.limit && (
        <div className="flex items-center justify-end gap-3">
          <span className="text-sm text-muted-foreground">
            {data.offset + 1}–{data.offset + data.pasajeros.length} de{" "}
            {data.total}
          </span>
          <Button
            variant="outline"
            disabled={offset === 0}
            onClick={() => setOffset(offset - data.limit)}
          >
            Anterior
          </Button>
          <Button
            variant="outline"
            disabled={offset + data.limit >= data.total}
            onClick={() => setOffset(offset + data.limit)}
          >
            Siguiente
          </Button>
        </div>
      )}

      <AlertDialog
        open={puedeEjecutar && pendiente !== null}
        onOpenChange={(open) => {
          if (!open && !cambiandoEstado) setPendiente(null)
        }}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>
              {reactivar ? "¿Reactivar pasajero?" : "¿Desactivar pasajero?"}
            </AlertDialogTitle>
            <AlertDialogDescription>
              {reactivar
                ? "El pasajero volverá a la pestaña Activos."
                : "El pasajero pasará a la pestaña Inactivos y se conservará su registro."}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={cambiandoEstado}>
              Cancelar
            </AlertDialogCancel>
            <AlertDialogAction
              disabled={cambiandoEstado}
              onClick={cambiarEstado}
              className="text-destructive-foreground bg-destructive text-white hover:bg-destructive/90"
            >
              {cambiandoEstado
                ? "Guardando…"
                : reactivar
                  ? "Reactivar"
                  : "Desactivar"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  )
}
