"use client"

import Link from "next/link"
import { useParams, useRouter } from "next/navigation"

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
  type PasajeroCamposConfig,
} from "../components/pasajeros-form"

const RECURSO = "cargas.gestion-cargas"
const RUTA_BASE = "/dashboard/cargas/gestion-cargas"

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

      // Si no existe un valor definido,
      // se solicita el dato al operador.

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

    // Una referencia necesita un campo
    // existente y habilitado en el modelo.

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

export default function NuevoPasajeroPage() {
  const { hasPermiso } = useUser()

  const puedeEjecutar = hasPermiso(RECURSO, "EJECUTAR")

  const router = useRouter()

  const params = useParams<{
    modeloId: string
  }>()

  const modeloId = Number(params.modeloId)

  const rutaPasajeros = `${RUTA_BASE}/${modeloId}/pasajeros`

  const modeloIdValido = Number.isSafeInteger(modeloId) && modeloId > 0

  // ============================================
  // CONSULTA INDIVIDUAL DEL MODELO
  // ============================================

  const { modelo, isLoading, error } = useModeloCarga(modeloId)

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
    : !puedeEjecutar
      ? "No tienes permiso para registrar pasajeros."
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
          nativeButton={false}
          render={<Link href={modeloIdValido ? rutaPasajeros : RUTA_BASE} />}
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
  // DEBUG TEMPORAL
  // ============================================

  // console.log("Configuración original:", configuracion.campos)

  // console.log("Clave de búsqueda:", claveBusqueda)

  // console.log("Campos del formulario:", JSON.stringify(campos, null, 2))

  // console.log("Configuración válida:", configuracionValida)

  // ============================================
  // ACCIONES
  // ============================================

  const cancelar = () => {
    router.push(rutaPasajeros)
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
          nativeButton={false}
          aria-label="Volver a gestión de pasajeros"
          render={<Link href={rutaPasajeros} />}
        >
          <ArrowLeft className="size-4" />
        </Button>

        <div>
          <h1 className="text-2xl font-semibold">Nuevo pasajero</h1>

          <p className="text-sm text-muted-foreground">
            Registra un pasajero asociado al modelo de carga.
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
        <div className="grid grid-cols-1 items-start gap-6 md:grid-cols-2">
          {/* COLUMNA IZQUIERDA */}
          <div className="min-w-0">
            <PasajeroForm
              key={modeloId}
              campos={campos}
              claveBusqueda={claveBusqueda}
              modo="crear"
              puedeGuardar={false}
              onCancel={cancelar}
            />
          </div>

          {/* COLUMNA DERECHA */}
          <div className="min-w-0 bg-red-400">
            {/* Agregar contenido aquí */}
            <p>codigo</p>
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
