"use client"

import * as React from "react"
import { useParams, useRouter } from "next/navigation"
import {
  PencilSimple,
  ArrowLeft,
  Clock,
  Buildings,
  Database,
  CalendarBlank,
  Stack,
  Eye,
  EyeSlash,
  CheckCircle,
  ListChecks,
  MagnifyingGlass,
  FileXls,
  LockSimple,
  Minus,
  WarningCircle,
  ArrowClockwise,
  Info,
} from "@phosphor-icons/react"
import useSWR, { useSWRConfig } from "swr"

import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Badge } from "@/components/ui/badge"
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs"

import { ChildrenLoader } from "@/components/children-loader"

// ─────────────────────────────────────────────
// Tipos
// ─────────────────────────────────────────────

interface ConfiguracionCampo {
  visible: boolean
  requerido: boolean
  origen: string
  valor?: string | number | boolean | null
  plantilla?: string
  capability_id?: number | string
  name?: string
  short_code?: string
}

interface ModeloCarga {
  id: number
  nombre: string
  descripcion?: string | null
  tipo: "persistente" | "directo"
  activo: boolean | number
  version: number
  convenio_nombre?: string | null
  convenio_account_code?: string | null
  created_at: string
  updated_at: string
  campos?: Record<string, unknown>
}

type FiltroCampo = "todos" | "visibles" | "requeridos"

// ─────────────────────────────────────────────
// Constantes
// ─────────────────────────────────────────────

const RUTA_BASE = "/dashboard/sistema/modelos-carga"

const ETIQUETAS_CAMPOS: Record<string, string> = {
  ng: "NG",
  os: "OS",
  rut: "RUT",
  pasajero: "Pasajero",
  grupo: "Grupo",
  telefono: "Teléfono",
  origen: "Origen",
  destino: "Destino",
  fecha: "Fecha",
  hora: "Hora",
  solicitante: "Solicitante",
  centro_costo: "Centro de costo",
  horabus: "Hora bus",
  motivo: "Motivo",
}

// ─────────────────────────────────────────────
// Fetcher
// ─────────────────────────────────────────────

async function fetcher(url: string): Promise<ModeloCarga> {
  const res = await fetch(url, { cache: "no-store" })

  if (!res.ok) {
    const err = await res.json().catch(() => ({}))

    throw new Error(
      typeof err.detail === "string" ? err.detail : "Error al cargar el modelo"
    )
  }

  return res.json()
}

// ─────────────────────────────────────────────
// Funciones auxiliares
// ─────────────────────────────────────────────

function obtenerNombreCampo(key: string) {
  return (
    ETIQUETAS_CAMPOS[key] ??
    key.replace(/_/g, " ").replace(/^./, (letra) => letra.toUpperCase())
  )
}

function formatearFecha(fecha?: string | null) {
  if (!fecha) return "—"

  const date = new Date(fecha)

  if (Number.isNaN(date.getTime())) return "—"

  return date.toLocaleString("es-CL", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  })
}

function normalizarTexto(texto: string) {
  return texto
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
}

// ─────────────────────────────────────────────
// Badge de origen
// ─────────────────────────────────────────────

function OrigenBadge({ origen }: { origen: string }) {
  switch (origen) {
    case "excel":
      return (
        <Badge
          variant="outline"
          className="gap-1.5 border-emerald-500/20 bg-emerald-500/10 text-emerald-700 dark:text-emerald-400"
        >
          <FileXls size={14} weight="duotone" />
          Excel
        </Badge>
      )

    case "plantilla":
      return (
        <Badge
          variant="outline"
          className="gap-1.5 border-blue-500/20 bg-blue-500/10 text-blue-700 dark:text-blue-400"
        >
          <Database size={14} weight="duotone" />
          Plantilla
        </Badge>
      )

    case "fijo":
      return (
        <Badge
          variant="outline"
          className="gap-1.5 border-amber-500/20 bg-amber-500/10 text-amber-700 dark:text-amber-400"
        >
          <LockSimple size={14} weight="duotone" />
          Fijo
        </Badge>
      )

    default:
      return (
        <Badge variant="secondary" className="capitalize">
          {origen || "Sin definir"}
        </Badge>
      )
  }
}

// ─────────────────────────────────────────────
// Indicador
// ─────────────────────────────────────────────

interface IndicadorProps {
  titulo: string
  valor: number
  descripcion: string
  icono: React.ReactNode
}

function Indicador({ titulo, valor, descripcion, icono }: IndicadorProps) {
  return (
    <Card>
      <CardContent className="flex flex-col gap-3 p-5">
        <div className="flex items-center justify-between gap-2">
          <span className="text-sm font-medium text-muted-foreground">
            {titulo}
          </span>

          <div className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-muted text-muted-foreground">
            {icono}
          </div>
        </div>

        <div className="space-y-1">
          <p className="text-3xl font-semibold tracking-tight tabular-nums">
            {valor}
          </p>

          <p className="text-xs text-muted-foreground">{descripcion}</p>
        </div>
      </CardContent>
    </Card>
  )
}

// ─────────────────────────────────────────────
// Configuración del campo
// ─────────────────────────────────────────────

function DetalleConfiguracion({ cfg }: { cfg: ConfiguracionCampo }) {
  const tieneValor =
    cfg.origen === "fijo" &&
    cfg.valor !== undefined &&
    cfg.valor !== null &&
    cfg.valor !== ""

  const tienePlantilla = cfg.origen === "plantilla" && Boolean(cfg.plantilla)

  const tieneCapability = Boolean(cfg.capability_id)

  if (!tieneValor && !tienePlantilla && !tieneCapability) {
    return <span className="text-muted-foreground">—</span>
  }

  return (
    <div className="flex flex-col gap-1.5 wrap-break-word whitespace-normal">
      {tieneValor && (
        <div>
          <span className="text-muted-foreground">Valor: </span>

          <span className="font-medium text-foreground">
            {String(cfg.valor)}
          </span>
        </div>
      )}

      {tienePlantilla && (
        <span className="text-foreground">{cfg.plantilla}</span>
      )}

      {tieneCapability && (
        <div className="flex flex-wrap items-center gap-1.5">
          {cfg.name && <span>{cfg.name}</span>}

          {cfg.short_code && (
            <Badge variant="secondary" className="text-[10px]">
              {cfg.short_code}
            </Badge>
          )}

          {!cfg.name && !cfg.short_code && (
            <span>Capability: {cfg.capability_id}</span>
          )}
        </div>
      )}
    </div>
  )
}

// ─────────────────────────────────────────────
// Página principal
// ─────────────────────────────────────────────

export default function VerModeloPage() {
  const params = useParams()
  const router = useRouter()

  const { mutate: actualizarCache } = useSWRConfig()

  const id = Number(params.id)
  const idValido = Number.isSafeInteger(id) && id > 0

  const [busqueda, setBusqueda] = React.useState("")
  const [filtro, setFiltro] = React.useState<FiltroCampo>("todos")

  const { data: nombreModelo } = useSWR<string>(
    idValido ? ["nombre-modelo-carga", id] : null,
    null
  )

  const {
    data: modelo,
    error,
    isLoading,
    isValidating,
    mutate,
  } = useSWR<ModeloCarga>(
    idValido ? `/api/sistema/modelos-carga/${id}` : null,
    fetcher
  )

  // ───────────────────────────────────────────
  // Campos del modelo
  // ───────────────────────────────────────────

  const entradas = React.useMemo(() => {
    return Object.entries(modelo?.campos ?? {}).filter(
      ([clave, configuracion]) =>
        clave !== "_sentido_direcciones" &&
        configuracion !== null &&
        typeof configuracion === "object" &&
        !Array.isArray(configuracion)
    ) as [string, ConfiguracionCampo][]
  }, [modelo?.campos])

  const totalCampos = entradas.length

  const totalVisibles = entradas.filter(([, cfg]) => cfg.visible).length

  const totalRequeridos = entradas.filter(([, cfg]) => cfg.requerido).length

  const camposFiltrados = React.useMemo(() => {
    const texto = normalizarTexto(busqueda.trim())

    return entradas.filter(([key, cfg]) => {
      const coincideBusqueda =
        normalizarTexto(obtenerNombreCampo(key)).includes(texto) ||
        normalizarTexto(key).includes(texto) ||
        normalizarTexto(cfg.origen ?? "").includes(texto)

      const coincideFiltro =
        filtro === "todos" ||
        (filtro === "visibles" && cfg.visible) ||
        (filtro === "requeridos" && cfg.requerido)

      return coincideBusqueda && coincideFiltro
    })
  }, [entradas, busqueda, filtro])

  // ───────────────────────────────────────────
  // Navegación
  // ───────────────────────────────────────────

  function volverAlListado() {
    router.push(RUTA_BASE)
  }

  async function editarModelo() {
    if (!modelo) return

    await actualizarCache(["nombre-modelo-carga", id], modelo.nombre, {
      revalidate: false,
    })

    router.push(`${RUTA_BASE}/${id}/editar`)
  }

  function limpiarFiltros() {
    setBusqueda("")
    setFiltro("todos")
  }

  // ───────────────────────────────────────────
  // Estado de carga
  // ───────────────────────────────────────────

  if (isLoading) {
    return <ChildrenLoader title={nombreModelo ?? "modelo de carga"} />
  }

  // ───────────────────────────────────────────
  // Estado de error
  // ───────────────────────────────────────────

  if (error || !modelo) {
    return (
      <div className="mx-auto flex w-full max-w-lg flex-col gap-4 px-4 py-12">
        <Button
          variant="outline"
          className="w-fit gap-2"
          onClick={volverAlListado}
        >
          <ArrowLeft size={18} />
          Volver al listado
        </Button>

        <Card>
          <CardContent className="flex flex-col items-center gap-5 p-8 text-center">
            <div className="flex size-14 items-center justify-center rounded-full bg-destructive/10 text-destructive">
              <WarningCircle size={30} weight="duotone" />
            </div>

            <div className="space-y-2">
              <h2 className="text-lg font-semibold">
                No se pudo cargar el modelo
              </h2>

              <p className="text-sm text-muted-foreground">
                {error?.message || "Modelo no encontrado"}
              </p>
            </div>

            {idValido && (
              <Button
                variant="outline"
                disabled={isValidating}
                onClick={() => void mutate().catch(() => undefined)}
              >
                <ArrowClockwise
                  size={18}
                  className={isValidating ? "animate-spin" : ""}
                />

                {isValidating ? "Reintentando..." : "Reintentar"}
              </Button>
            )}
          </CardContent>
        </Card>
      </div>
    )
  }

  // ───────────────────────────────────────────
  // Vista principal
  // ───────────────────────────────────────────

  return (
    <div className="mx-auto flex w-full max-w-6xl flex-col gap-6 px-4 py-6 sm:px-6 sm:py-8">
      {/* Navegación */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Button variant="outline" className="gap-2" onClick={volverAlListado}>
          <ArrowLeft size={18} />
          Volver al listado
        </Button>

        <span className="hidden text-xs text-muted-foreground sm:block">
          Sistema / Modelos de carga / Detalle
        </span>
      </div>

      {/* Encabezado del modelo */}
      <Card>
        <CardContent className="flex flex-col gap-5 p-5 sm:p-6">
          <div className="flex items-start gap-4">
            <div className="flex size-14 shrink-0 items-center justify-center rounded-xl bg-muted text-foreground">
              <Database size={30} weight="duotone" />
            </div>

            <div className="min-w-0 flex-1 space-y-1.5">
              <p className="text-xs font-medium text-muted-foreground">
                Detalle del modelo de carga
              </p>

              <h1 className="text-2xl font-semibold tracking-tight wrap-break-word sm:text-3xl">
                {modelo.nombre}
              </h1>

              <p className="text-sm text-muted-foreground">
                {modelo.descripcion || "Sin descripción"}
              </p>
            </div>
          </div>

          {/* Estado y acciones */}
          <div className="flex flex-col gap-4 border-t pt-5 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex flex-wrap items-center gap-2">
              <Badge
                variant="outline"
                className={
                  modelo.activo
                    ? "gap-1.5 border-emerald-500/20 bg-emerald-500/10 px-3 py-1 text-emerald-700 dark:text-emerald-400"
                    : "gap-1.5 bg-muted px-3 py-1 text-muted-foreground"
                }
              >
                <span
                  className={`size-1.5 rounded-full ${
                    modelo.activo ? "bg-emerald-500" : "bg-muted-foreground"
                  }`}
                />

                {modelo.activo ? "Activo" : "Inactivo"}
              </Badge>

              <Badge variant="secondary" className="px-3 py-1 capitalize">
                {modelo.tipo}
              </Badge>

              <span className="text-xs text-muted-foreground">
                Versión {modelo.version}
              </span>
            </div>

            <Button
              className="w-full gap-2 sm:w-auto"
              onClick={() => void editarModelo()}
            >
              <PencilSimple size={18} />
              Editar configuración
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* Indicadores */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <Indicador
          titulo="Campos configurados"
          valor={totalCampos}
          descripcion="Total de campos del modelo"
          icono={<Stack size={21} weight="duotone" />}
        />

        <Indicador
          titulo="Campos visibles"
          valor={totalVisibles}
          descripcion={`${totalCampos - totalVisibles} campos ocultos`}
          icono={<Eye size={21} weight="duotone" />}
        />

        <Indicador
          titulo="Campos requeridos"
          valor={totalRequeridos}
          descripcion={`${totalCampos - totalRequeridos} campos opcionales`}
          icono={<ListChecks size={21} weight="duotone" />}
        />
      </div>

      {/* Información general */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Info size={20} weight="duotone" />
            Información general
          </CardTitle>

          <CardDescription>
            Datos principales y antecedentes del modelo de carga.
          </CardDescription>
        </CardHeader>

        <CardContent>
          <div className="grid grid-cols-1 gap-6 sm:grid-cols-2">
            {/* Convenio */}
            <div className="flex items-start gap-3">
              <div className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-muted text-muted-foreground">
                <Buildings size={21} weight="duotone" />
              </div>

              <div className="min-w-0 space-y-1">
                <p className="text-xs font-medium text-muted-foreground">
                  Convenio asociado
                </p>

                <p className="text-sm font-medium wrap-break-word">
                  {modelo.convenio_nombre || "Sin convenio"}
                </p>

                {modelo.convenio_account_code && (
                  <p className="text-xs text-muted-foreground">
                    Código de cuenta: {modelo.convenio_account_code}
                  </p>
                )}
              </div>
            </div>

            {/* Tipo de modelo */}
            <div className="flex items-start gap-3">
              <div className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-muted text-muted-foreground">
                <Database size={21} weight="duotone" />
              </div>

              <div className="space-y-1">
                <p className="text-xs font-medium text-muted-foreground">
                  Tipo de modelo
                </p>

                <p className="text-sm font-medium capitalize">{modelo.tipo}</p>

                <p className="text-xs text-muted-foreground">
                  {modelo.tipo === "persistente"
                    ? "Utiliza pasajeros almacenados"
                    : "Utiliza información de la planilla Excel"}
                </p>
              </div>
            </div>

            {/* Fecha de creación */}
            <div className="flex items-start gap-3">
              <div className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-muted text-muted-foreground">
                <CalendarBlank size={21} weight="duotone" />
              </div>

              <div className="space-y-1">
                <p className="text-xs font-medium text-muted-foreground">
                  Fecha de creación
                </p>

                <p className="text-sm font-medium">
                  {formatearFecha(modelo.created_at)}
                </p>
              </div>
            </div>

            {/* Última actualización */}
            <div className="flex items-start gap-3">
              <div className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-muted text-muted-foreground">
                <Clock size={21} weight="duotone" />
              </div>

              <div className="space-y-1">
                <p className="text-xs font-medium text-muted-foreground">
                  Última actualización
                </p>

                <p className="text-sm font-medium">
                  {formatearFecha(modelo.updated_at)}
                </p>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Configuración de campos */}
      <Card>
        <CardHeader>
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div className="space-y-1.5">
              <CardTitle className="flex items-center gap-2">
                <ListChecks size={21} weight="duotone" />
                Configuración de campos
              </CardTitle>

              <CardDescription>
                Consulta la visibilidad, obligatoriedad y origen de los datos de
                este modelo.
              </CardDescription>
            </div>

            <Badge variant="secondary" className="px-3 py-1">
              {totalCampos} campos
            </Badge>
          </div>
        </CardHeader>

        <CardContent className="flex flex-col gap-5">
          {/* Buscador y filtros */}
          <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
            <div className="relative w-full lg:max-w-xs">
              <MagnifyingGlass
                size={18}
                className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-muted-foreground"
              />

              <Input
                aria-label="Buscar campo"
                placeholder="Buscar campo..."
                value={busqueda}
                onChange={(event) => setBusqueda(event.target.value)}
                className="pl-9"
              />
            </div>

            <Tabs
              value={filtro}
              onValueChange={(value) => setFiltro(value as FiltroCampo)}
            >
              <TabsList className="w-full sm:w-auto">
                <TabsTrigger value="todos">Todos</TabsTrigger>

                <TabsTrigger value="visibles">Visibles</TabsTrigger>

                <TabsTrigger value="requeridos">Requeridos</TabsTrigger>
              </TabsList>
            </Tabs>
          </div>

          {/* Tabla */}
          <div className="overflow-hidden rounded-lg border">
            <Table>
              <TableHeader className="bg-muted/50">
                <TableRow>
                  <TableHead className="pl-4">Campo</TableHead>

                  <TableHead className="text-center">Visible</TableHead>

                  <TableHead className="text-center">Requerido</TableHead>

                  <TableHead>Origen</TableHead>

                  <TableHead className="min-w-40">Configuración</TableHead>
                </TableRow>
              </TableHeader>

              <TableBody>
                {camposFiltrados.length > 0 ? (
                  camposFiltrados.map(([key, cfg]) => (
                    <TableRow
                      key={key}
                      className={
                        !cfg.visible ? "bg-muted/20 text-muted-foreground" : ""
                      }
                    >
                      {/* Nombre */}
                      <TableCell className="py-3 pl-4 font-medium">
                        {obtenerNombreCampo(key)}
                      </TableCell>

                      {/* Visible */}
                      <TableCell>
                        <div className="flex items-center justify-center gap-1.5">
                          {cfg.visible ? (
                            <>
                              <Eye
                                size={17}
                                weight="duotone"
                                className="text-emerald-600 dark:text-emerald-400"
                              />

                              <span className="text-xs">Sí</span>
                            </>
                          ) : (
                            <>
                              <EyeSlash
                                size={17}
                                className="text-muted-foreground"
                              />

                              <span className="text-xs text-muted-foreground">
                                No
                              </span>
                            </>
                          )}
                        </div>
                      </TableCell>

                      {/* Requerido */}
                      <TableCell>
                        <div className="flex items-center justify-center gap-1.5">
                          {cfg.requerido ? (
                            <>
                              <CheckCircle
                                size={17}
                                weight="fill"
                                className="text-emerald-600 dark:text-emerald-400"
                              />

                              <span className="text-xs">Sí</span>
                            </>
                          ) : (
                            <>
                              <Minus
                                size={16}
                                className="text-muted-foreground"
                              />

                              <span className="text-xs text-muted-foreground">
                                No
                              </span>
                            </>
                          )}
                        </div>
                      </TableCell>

                      {/* Origen */}
                      <TableCell>
                        <OrigenBadge origen={cfg.origen} />
                      </TableCell>

                      {/* Configuración */}
                      <TableCell className="max-w-64 py-3 text-xs whitespace-normal text-muted-foreground">
                        <DetalleConfiguracion cfg={cfg} />
                      </TableCell>
                    </TableRow>
                  ))
                ) : (
                  <TableRow>
                    <TableCell colSpan={5}>
                      <div className="flex flex-col items-center gap-3 py-12 text-center">
                        <div className="flex size-12 items-center justify-center rounded-full bg-muted">
                          <MagnifyingGlass
                            size={24}
                            className="text-muted-foreground"
                          />
                        </div>

                        <div className="space-y-1">
                          <p className="text-sm font-medium">
                            No se encontraron campos
                          </p>

                          <p className="text-xs text-muted-foreground">
                            {totalCampos === 0
                              ? "Este modelo no tiene campos configurados."
                              : "Prueba con otra búsqueda o modifica los filtros."}
                          </p>
                        </div>

                        {(busqueda || filtro !== "todos") && (
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={limpiarFiltros}
                          >
                            Limpiar filtros
                          </Button>
                        )}
                      </div>
                    </TableCell>
                  </TableRow>
                )}
              </TableBody>
            </Table>
          </div>

          {/* Resumen de resultados */}
          <div className="flex flex-wrap items-center justify-between gap-3">
            <p className="text-xs text-muted-foreground">
              Mostrando {camposFiltrados.length} de {totalCampos} campos
            </p>

            {(busqueda || filtro !== "todos") && (
              <Button variant="ghost" size="sm" onClick={limpiarFiltros}>
                Limpiar filtros
              </Button>
            )}
          </div>
        </CardContent>
      </Card>

      {/* Pie de página */}
      <div className="flex items-center justify-center gap-2 pb-2 text-xs text-muted-foreground">
        <Info size={15} />

        <span>
          Esta vista es de solo lectura. Para realizar cambios, selecciona
          Editar configuración.
        </span>
      </div>
    </div>
  )
}
