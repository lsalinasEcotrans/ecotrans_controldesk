"use client"

import { useEffect, useState } from "react"
import Link from "next/link"
import { useParams, usePathname, useRouter } from "next/navigation"
import { ArrowLeft, Database, WarningCircle } from "@phosphor-icons/react"
import { useUser } from "@/components/user-provider"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { ChildrenLoader } from "@/components/children-loader"
import { Alert, AlertTitle, AlertDescription } from "@/components/ui/alert"
import { useModeloCarga } from "@/app/dashboard/sistema/modelos-carga/hooks/use-modelos-carga"
import {
  CAMPOS_SERVICIO,
  PasajeroForm,
  type PasajeroCampo,
  type PasajeroCampoDireccion,
  type PasajeroCamposConfig,
  type PasajeroFormData,
} from "./pasajeros-form"
import {
  Map,
  MapMarker,
  MarkerContent,
  MarkerPopup,
  MapControls,
  useMap,
} from "@/components/ui/map"
import { coordenadasValidas } from "@/services/ghost/ghost-api"
import type { DireccionGeorreferenciada } from "@/services/ghost/types"

import { notify } from "@/lib/toast"
import {
  useActualizarPasajeros,
  useCrearPasajero,
  usePasajero,
} from "../../../hooks/use-pasajeros"
import {
  consultarPasajeros,
  rutaApiPasajeros,
} from "../../../services/pasajeros-api"

const RECURSO = "cargas.gestion-cargas"
const RUTA_BASE = "/dashboard/cargas/gestion-cargas"

type DireccionesMapa = {
  origen: DireccionGeorreferenciada | null
  destino: DireccionGeorreferenciada | null
}

function AjustarMapa({ origen, destino }: DireccionesMapa) {
  const { map, isLoaded } = useMap()
  const ox = origen?.longitud
  const oy = origen?.latitud
  const dx = destino?.longitud
  const dy = destino?.latitud

  useEffect(() => {
    if (!map || !isLoaded) return

    const puntos: [number, number][] = []
    if (
      typeof ox === "number" &&
      typeof oy === "number" &&
      coordenadasValidas({ longitude: ox, latitude: oy })
    ) {
      puntos.push([ox, oy])
    }
    if (
      typeof dx === "number" &&
      typeof dy === "number" &&
      coordenadasValidas({ longitude: dx, latitude: dy })
    ) {
      puntos.push([dx, dy])
    }

    const contenedor = map.getContainer()
    let frame = 0

    const ajustar = () => {
      cancelAnimationFrame(frame)
      frame = requestAnimationFrame(() => {
        const ancho = contenedor.clientWidth
        const alto = contenedor.clientHeight
        if (ancho < 80 || alto < 80) return

        map.stop()
        map.resize()

        if (puntos.length === 0) {
          map.jumpTo({ center: [-70.635, -33.436], zoom: 10 })
          return
        }

        if (
          puntos.length === 1 ||
          (puntos[0][0] === puntos[1][0] && puntos[0][1] === puntos[1][1])
        ) {
          map.easeTo({ center: puntos[0], zoom: 16, duration: 500 })
          return
        }

        // Orden explícito: suroeste y noreste, nunca origen y destino.
        const bounds: [[number, number], [number, number]] = [
          [
            Math.min(puntos[0][0], puntos[1][0]),
            Math.min(puntos[0][1], puntos[1][1]),
          ],
          [
            Math.max(puntos[0][0], puntos[1][0]),
            Math.max(puntos[0][1], puntos[1][1]),
          ],
        ]
        const padding = Math.min(80, Math.floor(Math.min(ancho, alto) * 0.18))
        const camera = map.cameraForBounds(bounds, { padding, maxZoom: 16 })

        if (!camera || !Number.isFinite(camera.zoom)) return

        // Evitar el alejamiento intermedio de la animación flyTo.
        map.easeTo({ ...camera, duration: 500 })
      })
    }

    const observer = new ResizeObserver(ajustar)
    observer.observe(contenedor)
    ajustar()

    return () => {
      observer.disconnect()
      cancelAnimationFrame(frame)
    }
  }, [map, isLoaded, ox, oy, dx, dy])

  return null
}

function MapaPasajero({ origen, destino }: DireccionesMapa) {
  const puntos = [
    { tipo: "Origen", letra: "A", color: "bg-green-600", direccion: origen },
    { tipo: "Destino", letra: "B", color: "bg-blue-600", direccion: destino },
  ]

  return (
    <Map center={[-70.635, -33.436]} zoom={10} renderWorldCopies={false}>
      <AjustarMapa origen={origen} destino={destino} />
      <MapControls position="top-right" />
      {puntos.map(({ tipo, letra, color, direccion }) =>
        direccion ? (
          <MapMarker
            key={tipo}
            longitude={direccion.longitud}
            latitude={direccion.latitud}
            anchor="bottom"
          >
            <MarkerContent>
              <div className="flex flex-col items-center" title={tipo}>
                <button
                  type="button"
                  aria-label={`${tipo}: ${direccion.direccion}`}
                  className={`flex size-9 items-center justify-center rounded-full border-2 border-white font-semibold text-white shadow-md ${color}`}
                >
                  {letra}
                </button>
                <div
                  className={`-mt-1 size-3 rotate-45 border-r-2 border-b-2 border-white ${color}`}
                />
              </div>
            </MarkerContent>
            <MarkerPopup closeButton>
              <p className="font-semibold">{tipo}</p>
              <p className="text-sm">{direccion.direccion}</p>
            </MarkerPopup>
          </MapMarker>
        ) : null
      )}
    </Map>
  )
}

// ============================================
// VALIDAR OBJETOS
// ============================================
function esObjeto(valor: unknown): valor is Record<string, unknown> {
  return typeof valor === "object" && valor !== null && !Array.isArray(valor)
}

// ============================================
// VALIDAR CAMPO DEL CATÁLOGO
// ============================================
function esCampoServicio(valor: string): valor is PasajeroCampo {
  return CAMPOS_SERVICIO.some((campo) => campo === valor)
}

// ============================================
// OBTENER CLAVE DE BÚSQUEDA
// ============================================
function obtenerClaveBusqueda(
  configuracion: unknown
): "rut" | "telefono" | null {
  if (!esObjeto(configuracion)) return null
  const rut = configuracion.rut
  const telefono = configuracion.telefono
  const claveRut = esObjeto(rut) && rut.clave_busqueda === true
  const claveTelefono = esObjeto(telefono) && telefono.clave_busqueda === true
  // Debe existir exactamente una clave.
  if (claveRut === claveTelefono) {
    return null
  }
  return claveRut ? "rut" : "telefono"
}

// ============================================
// DETECTAR REFERENCIAS A DATOS DEL PASAJERO
// ============================================
function obtenerReferenciasPasajero(contenido: unknown): PasajeroCampo[] {
  if (typeof contenido !== "string") {
    return []
  }
  const referencias = new Set<PasajeroCampo>()
  const expresion = /\{pasajero\.([a-zA-Z_][a-zA-Z0-9_]*)(?=\s*[,}]|\s*$)/g
  for (const coincidencia of contenido.matchAll(expresion)) {
    const campo = coincidencia[1]
    if (esCampoServicio(campo)) {
      referencias.add(campo)
    }
  }
  return Array.from(referencias)
}

// ============================================
// CONFIGURACIÓN DINÁMICA DEL PASAJERO
// ============================================
function obtenerCamposPasajero(
  configuracion: unknown,
  claveBusqueda: "rut" | "telefono"
): PasajeroCamposConfig | null {
  if (!esObjeto(configuracion)) {
    return null
  }
  const campos: PasajeroCamposConfig = {}
  const dependencias = new Set<PasajeroCampo>()

  // ============================================
  // PRIMER RECORRIDO
  // VALIDAR CONFIGURACIÓN Y DETECTAR REFERENCIAS
  // ============================================
  for (const campo of CAMPOS_SERVICIO) {
    const config = configuracion[campo]
    if (config === undefined) continue
    if (!esObjeto(config)) {
      return null
    }
    if (
      typeof config.visible !== "boolean" ||
      typeof config.requerido !== "boolean"
    ) {
      return null
    }
    if (!config.visible) continue
    if (
      config.origen !== "excel" &&
      config.origen !== "fijo" &&
      config.origen !== "plantilla"
    ) {
      return null
    }

    // Detectar referencias utilizadas en plantillas.
    if (config.origen === "plantilla") {
      const referencias = obtenerReferenciasPasajero(config.plantilla)
      for (const referencia of referencias) {
        dependencias.add(referencia)
      }
    }

    // Detectar referencias utilizadas en valores fijos.
    if (config.origen === "fijo") {
      const referencias = obtenerReferenciasPasajero(config.valor)
      for (const referencia of referencias) {
        dependencias.add(referencia)
      }
    }
  }

  // ============================================
  // SEGUNDO RECORRIDO
  // DETERMINAR CAMPOS DE INGRESO MANUAL
  // ============================================
  for (const campo of CAMPOS_SERVICIO) {
    const config = configuracion[campo]
    if (!esObjeto(config)) continue
    if (config.visible !== true) continue
    const requerido = config.requerido === true

    // ------------------------------------------
    // CLAVE DE BÚSQUEDA
    // ------------------------------------------
    if (campo === claveBusqueda) {
      campos[campo] = {
        visible: true,
        requerido: true,
      }
      continue
    }

    // ------------------------------------------
    // DEPENDENCIA DE UNA PLANTILLA O REFERENCIA
    // ------------------------------------------
    if (dependencias.has(campo)) {
      campos[campo] = {
        visible: true,
        requerido,
      }

      continue
    }

    // ------------------------------------------
    // CAMPOS OBTENIDOS DESDE EXCEL
    // ------------------------------------------
    if (config.origen === "excel") {
      continue
    }

    // ------------------------------------------
    // CAMPOS GENERADOS POR PLANTILLA
    // ------------------------------------------
    if (config.origen === "plantilla") {
      continue
    }

    // ------------------------------------------
    // CAMPOS FIJOS
    // ------------------------------------------
    if (config.origen === "fijo") {
      const valor = config.valor

      const valorVacio =
        valor === undefined ||
        valor === null ||
        (typeof valor === "string" && valor.trim() === "")

      if (valorVacio) {
        campos[campo] = {
          visible: true,
          requerido,
        }
      }
    }
  }

  // ============================================
  // VALIDAR DEPENDENCIAS
  // ============================================
  for (const dependencia of dependencias) {
    const config = configuracion[dependencia]
    if (!esObjeto(config) || config.visible !== true) {
      return null
    }
  }

  // ============================================
  // VALIDAR CLAVE DE BÚSQUEDA
  // ============================================
  if (campos[claveBusqueda]?.visible !== true) {
    return null
  }
  return campos
}

// ============================================
// PÁGINA
// ============================================

export function PasajeroEditor({
  editar = false,
  prefijados,
  pasajeroSeleccionado,
  alCerrar,
  alGuardar,
}: {
  editar?: boolean
  prefijados?: PasajeroFormData
  pasajeroSeleccionado?: number
  alCerrar?: () => void
  alGuardar?: () => void
}) {
  const { hasPermiso, loading } = useUser()
  const puedeVer = hasPermiso(RECURSO, "VER")
  const pathname = usePathname()
  const puedeEjecutar = hasPermiso(RECURSO, "EJECUTAR")
  const router = useRouter()
  const params = useParams<{
    modeloId: string
    pasajeroId?: string
  }>()
  const modeloId = Number(params.modeloId)
  const rutaPasajeros = `${RUTA_BASE}/${modeloId}/pasajeros`
  const modeloIdValido = Number.isSafeInteger(modeloId) && modeloId > 0

  // ============================================
  // CONSULTA INDIVIDUAL DEL MODELO
  // ============================================
  const pasajeroId = pasajeroSeleccionado ?? Number(params.pasajeroId)
  const pasajeroIdValido = Number.isSafeInteger(pasajeroId) && pasajeroId > 0
  const habilitado = !loading && puedeVer && puedeEjecutar && modeloIdValido
  const alta = useModeloCarga(!editar && habilitado ? modeloId : NaN, "cargas")
  const detalle = usePasajero(
    modeloId,
    pasajeroId,
    editar && habilitado && pasajeroIdValido
  )
  const modelo = editar ? detalle.data?.modelo : alta.modelo
  const error = editar ? detalle.error : alta.error
  const isLoading = editar ? detalle.isLoading : alta.isLoading
  const { crear, guardando } = useCrearPasajero(modeloId)
  const actualizar = useActualizarPasajeros(modeloId)
  const datosIniciales = detalle.data?.datos ?? prefijados
  const [direcciones, setDirecciones] = useState<Partial<DireccionesMapa>>({})
  const origen =
    direcciones.origen === undefined
      ? (datosIniciales?.origen ?? null)
      : direcciones.origen
  const destino =
    direcciones.destino === undefined
      ? (datosIniciales?.destino ?? null)
      : direcciones.destino

  useEffect(() => {
    if (!loading && !puedeVer) {
      router.replace(
        `/dashboard/sin-acceso?from=${encodeURIComponent(pathname)}`
      )
    }
  }, [loading, puedeVer, router, pathname])

  if (loading || !puedeVer) return null

  function actualizarDireccion(
    campo: PasajeroCampoDireccion,
    direccion: DireccionGeorreferenciada | null
  ) {
    setDirecciones((anterior) => ({
      ...anterior,
      [campo]:
        direccion &&
        coordenadasValidas({
          latitude: direccion.latitud,
          longitude: direccion.longitud,
        })
          ? direccion
          : null,
    }))
  }

  // ============================================
  // ESTADO DE CARGA
  // ============================================
  if (isLoading && modeloIdValido) {
    return (
      <div className="space-y-6 p-6">
        <ChildrenLoader />
      </div>
    )
  }

  // ============================================
  // VALIDACIONES
  // ============================================
  const mensajeError = !modeloIdValido
    ? "El identificador del modelo no es válido."
    : editar && !pasajeroIdValido
      ? "El identificador del pasajero no es válido."
      : !puedeEjecutar
        ? "Esta acción requiere el permiso EJECUTAR."
        : error
          ? error.message || "No se pudo cargar el modelo."
          : !modelo
            ? "El modelo de carga no existe."
            : !modelo.activo
              ? "El modelo de carga está inactivo."
              : modelo.tipo !== "persistente"
                ? "Este modelo no permite registrar pasajeros."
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
          nativeButton={Boolean(alCerrar)}
          render={
            alCerrar ? undefined : (
              <Link href={modeloIdValido ? rutaPasajeros : RUTA_BASE} />
            )
          }
          onClick={alCerrar}
        >
          <ArrowLeft className="size-4" />
          Volver
        </Button>
      </div>
    )
  }

  // ============================================
  // CONFIGURACIÓN DEL MODELO
  // ============================================
  const modeloData: unknown = modelo
  const configuracion = esObjeto(modeloData) ? modeloData : {}
  const claveBusqueda = obtenerClaveBusqueda(configuracion.campos)
  const campos = claveBusqueda
    ? obtenerCamposPasajero(configuracion.campos, claveBusqueda)
    : null
  const configuracionValida =
    campos !== null &&
    claveBusqueda !== null &&
    campos[claveBusqueda]?.visible === true

  // ============================================
  // ACCIONES
  // ============================================
  const cancelar = () => {
    if (alCerrar) alCerrar()
    else router.push(rutaPasajeros)
  }

  const guardar = async (datos: PasajeroFormData) => {
    if (!puedeEjecutar) return
    const respuesta = editar
      ? await consultarPasajeros<{ mensaje: string }>(
          `${rutaApiPasajeros(modeloId)}/${pasajeroId}`,
          {
            method: "PUT",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ datos }),
          }
        )
      : await crear({ datos })
    await actualizar(editar ? pasajeroId : undefined)
    notify.success(respuesta.mensaje)
    if (alGuardar) alGuardar()
    else router.push(rutaPasajeros)
  }

  // ============================================
  // RENDER PRINCIPAL
  // ============================================
  return (
    <div className="space-y-6 p-6">
      {/* ENCABEZADO */}
      <div className="flex items-center gap-3">
        <Button
          variant="outline"
          size="icon"
          nativeButton={Boolean(alCerrar)}
          aria-label="Volver a gestión de pasajeros"
          render={alCerrar ? undefined : <Link href={rutaPasajeros} />}
          onClick={alCerrar}
        >
          <ArrowLeft className="size-4" />
        </Button>
        <div>
          <h1 className="text-2xl font-semibold">
            {editar ? "Editar pasajero" : "Nuevo pasajero"}
          </h1>
          <p className="text-sm text-muted-foreground">
            {editar
              ? "Actualiza los datos del pasajero."
              : "Registra un pasajero asociado al modelo de carga."}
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

      {/* FORMULARIO DINÁMICO */}
      {configuracionValida && campos && claveBusqueda ? (
        <div className="grid grid-cols-1 items-stretch gap-6 md:grid-cols-2">
          {/* COLUMNA IZQUIERDA */}
          <div className="min-w-0">
            <PasajeroForm
              key={modeloId}
              campos={campos}
              claveBusqueda={claveBusqueda}
              modo={editar ? "editar" : "crear"}
              datosIniciales={datosIniciales}
              puedeGuardar={puedeEjecutar}
              guardando={guardando}
              onSubmit={guardar}
              onCancel={cancelar}
              onDireccionChange={actualizarDireccion}
            />
          </div>

          {/* COLUMNA DERECHA */}
          <div className="relative min-h-80 min-w-0 overflow-hidden rounded-xl border">
            <div className="absolute inset-0">
              <MapaPasajero key={modeloId} origen={origen} destino={destino} />
            </div>
            <div className="pointer-events-none absolute top-3 left-3 z-10 flex gap-3 rounded-lg border bg-background/95 px-3 py-2 text-xs shadow-sm">
              <span className="flex items-center gap-2">
                <span className="size-3 rounded-full bg-green-600" />
                Origen
              </span>
              <span className="flex items-center gap-2">
                <span className="size-3 rounded-full bg-blue-600" />
                Destino
              </span>
            </div>
          </div>
        </div>
      ) : (
        <Alert variant="destructive">
          <WarningCircle className="size-4" />

          <AlertTitle>Configuración incompleta</AlertTitle>

          <AlertDescription>
            No se pudo identificar una configuración válida de los campos, sus
            dependencias o la clave de búsqueda del modelo de carga.
          </AlertDescription>
        </Alert>
      )}
    </div>
  )
}
