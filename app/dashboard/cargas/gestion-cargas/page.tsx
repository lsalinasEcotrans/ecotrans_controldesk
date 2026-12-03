"use client"

import {
  Table,
  WarningCircle,
  Play,
  Users,
  DownloadSimple,
  Info,
} from "@phosphor-icons/react"

import { Badge } from "@/components/ui/badge"
import { ChildrenLoader } from "@/components/children-loader"
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"

import {
  Table as TableUI,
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
  ContextMenuSeparator,
  ContextMenuTrigger,
} from "@/components/ui/context-menu"

import { useUser } from "@/components/user-provider"
import { useRouter } from "next/navigation"

import { useModelosCarga } from "../../sistema/modelos-carga/hooks/use-modelos-carga"

type Modelo = ReturnType<typeof useModelosCarga>["modelos"][number]

// Recurso de permiso (debe coincidir con el del backend y el del RouteGuard)
const RECURSO = "cargas.gestion-cargas"

const columnas = ["Nombre", "Tipo", "Convenio", "Activo"]

export default function GestionCargaPage() {
  const { hasPermiso } = useUser()
  const puedeEjecutar = hasPermiso(RECURSO, "EJECUTAR")

  const { modelos, isLoading, error } = useModelosCarga()

  const router = useRouter()

  const estado = error
    ? error.message || "No se pudieron cargar los modelos."
    : "Todavía no hay modelos de carga registrados."

  // ============================================
  // ACCIONES DE LOS MODELOS
  // ============================================

  const crearServicios = (modelo: Modelo) => {
    if (!puedeEjecutar) return
    console.log("Crear servicios:", modelo)
    // TODO: conectar con el flujo de creación de servicios.
  }

  const gestionarPasajeros = (modelo: Modelo) => {
    if (!puedeEjecutar) return
    if (!modelo.activo || modelo.tipo !== "persistente") return
    router.push(`/dashboard/cargas/gestion-cargas/${modelo.id}/pasajeros`)
  }

  const descargarFormato = (modelo: Modelo) => {
    if (!puedeEjecutar) return
    console.log("Descargar formato:", modelo)
    // TODO: conectar con la descarga del Excel publicado.
  }

  // ============================================
  // ESTADO DE CARGA
  // ============================================

  if (isLoading) {
    return (
      <div className="space-y-6 p-6">
        <ChildrenLoader />
      </div>
    )
  }

  // ============================================
  // RENDER PRINCIPAL
  // ============================================

  return (
    <div className="space-y-6 p-6">
      {/* ENCABEZADO */}
      <div>
        <h1 className="text-2xl font-semibold">Gestión de cargas</h1>
        <p className="text-sm text-muted-foreground">
          Realiza la gestión de las cargas de datos.
        </p>
      </div>

      {/* TABLA */}
      <div className="overflow-x-auto rounded-xl border bg-card text-card-foreground shadow-sm">
        <TableUI aria-label="Modelos de carga">
          <TableHeader className="bg-muted/40">
            <TableRow className="hover:bg-transparent">
              {columnas.map((columna) => (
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
            {/* SIN DATOS O ERROR */}
            {error || modelos.length === 0 ? (
              <TableRow>
                <TableCell
                  colSpan={columnas.length}
                  className="px-4 py-12 text-center whitespace-normal"
                >
                  <div
                    role={error ? "alert" : "status"}
                    className="flex flex-col items-center gap-2"
                  >
                    {error ? (
                      <WarningCircle
                        aria-hidden="true"
                        className="size-6 text-destructive"
                      />
                    ) : (
                      <Table
                        aria-hidden="true"
                        className="size-6 text-muted-foreground"
                      />
                    )}

                    <p className="text-sm text-muted-foreground">{estado}</p>
                  </div>
                </TableCell>
              </TableRow>
            ) : (
              /* LISTADO DE MODELOS */
              modelos.map((modelo) => (
                <ContextMenu key={modelo.id}>
                  <ContextMenuTrigger
                    render={
                      <TableRow className="h-14 cursor-context-menu border-t hover:bg-muted/40 [&>td]:px-4" />
                    }
                  >
                    {/* NOMBRE */}
                    <TableCell className="font-medium">
                      {modelo.nombre}
                    </TableCell>

                    {/* TIPO */}
                    <TableCell className="capitalize">{modelo.tipo}</TableCell>

                    {/* CONVENIO */}
                    <TableCell>
                      {modelo.convenio_account_code
                        ? `${modelo.convenio_account_code} — ${
                            modelo.convenio_nombre ?? ""
                          }`
                        : "—"}
                    </TableCell>

                    {/* ESTADO */}
                    <TableCell>
                      <Badge variant={modelo.activo ? "default" : "secondary"}>
                        {modelo.activo ? "Activo" : "Inactivo"}
                      </Badge>
                    </TableCell>
                  </ContextMenuTrigger>

                  {/* MENÚ CONTEXTUAL */}
                  <ContextMenuContent className="w-64">
                    {/* MODELO SELECCIONADO */}
                    <div className="px-2 py-2">
                      <p className="text-[11px] font-medium text-muted-foreground">
                        Modelo seleccionado
                      </p>
                      <p
                        className="mt-1 truncate text-sm font-semibold"
                        title={modelo.nombre}
                      >
                        {modelo.nombre}
                      </p>
                    </div>

                    <ContextMenuSeparator />

                    {/* CREAR SERVICIOS */}
                    <ContextMenuItem
                      disabled={!modelo.activo || !puedeEjecutar}
                      onClick={() => crearServicios(modelo)}
                    >
                      <Play />
                      Crear servicios
                    </ContextMenuItem>

                    {/* GESTIONAR PASAJEROS */}
                    {modelo.tipo === "persistente" && (
                      <ContextMenuItem
                        disabled={!modelo.activo || !puedeEjecutar}
                        onClick={() => gestionarPasajeros(modelo)}
                      >
                        <Users />
                        Gestionar pasajeros
                      </ContextMenuItem>
                    )}

                    <ContextMenuSeparator />

                    {/* DESCARGAR FORMATO */}
                    <ContextMenuItem
                      disabled={!puedeEjecutar}
                      onClick={() => descargarFormato(modelo)}
                    >
                      <DownloadSimple />
                      Descargar formato Excel
                    </ContextMenuItem>
                  </ContextMenuContent>
                </ContextMenu>
              ))
            )}
          </TableBody>
        </TableUI>
      </div>

      {/* INDICACIÓN */}
      <Alert className="border-blue-200 bg-blue-50 text-blue-900 dark:border-blue-800 dark:bg-blue-950/30 dark:text-blue-200">
        <Info className="size-4 text-blue-600 dark:text-blue-400" />

        <AlertTitle className="text-sm font-medium">
          Información sobre los modelos de carga
        </AlertTitle>

        <AlertDescription className="text-blue-800 dark:text-blue-300">
          <p className="text-xs">
            Haz clic derecho sobre un modelo para consultar las acciones
            disponibles.
          </p>

          <div className="border-t border-blue-200 pt-3 text-xs leading-relaxed dark:border-blue-800">
            <p className="m-0">
              <strong className="text-blue-950 dark:text-blue-100">
                Persistente:
              </strong>{" "}
              Permite registrar y mantener pasajeros con sus datos habituales
              para reutilizarlos en futuras programaciones.
            </p>

            <p className="m-0">
              <strong className="text-blue-950 dark:text-blue-100">
                Directo:
              </strong>{" "}
              Permite cargar servicios desde un archivo Excel, sin requerir el
              registro previo de pasajeros.
            </p>
          </div>
        </AlertDescription>
      </Alert>
    </div>
  )
}
