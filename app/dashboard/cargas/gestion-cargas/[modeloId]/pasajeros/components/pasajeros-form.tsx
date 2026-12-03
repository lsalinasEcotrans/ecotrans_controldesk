"use client"

import { useState, type FormEvent } from "react"

import {
  User,
  MapPin,
  Note,
  FloppyDisk,
  Calendar,
  SpinnerGap,
} from "@phosphor-icons/react"

import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"

import { AddressAutocomplete } from "@/components/ghost/address-autocomplete"

import type { DireccionGeorreferenciada } from "@/services/ghost/types"

import { coordenadasValidas } from "@/services/ghost/ghost-api"

// ============================================
// CATÁLOGO DE CAMPOS
// ============================================

export const CAMPOS_SERVICIO = [
  "ng",
  "os",
  "rut",
  "hora",
  "fecha",
  "grupo",
  "motivo",
  "origen",
  "destino",
  "pasajero",
  "telefono",
  "solicitante",
  "centro_costo",
  "nota_central",
  "nota_conductor",
] as const

// ============================================
// TIPOS
// ============================================

export type PasajeroCampo = (typeof CAMPOS_SERVICIO)[number]

export type PasajeroCampoDireccion = "origen" | "destino"

export type PasajeroCampoTexto = Exclude<PasajeroCampo, PasajeroCampoDireccion>

export type PasajeroFormData = Partial<
  Record<PasajeroCampoTexto, string> &
    Record<PasajeroCampoDireccion, DireccionGeorreferenciada | null>
>

export type PasajeroCamposConfig = Partial<
  Record<
    PasajeroCampo,
    {
      visible: boolean
      requerido: boolean
    }
  >
>

interface PasajeroFormProps {
  campos: PasajeroCamposConfig
  claveBusqueda: "rut" | "telefono"
  datosIniciales?: PasajeroFormData
  modo?: "crear" | "editar"
  guardando?: boolean
  puedeGuardar?: boolean
  onSubmit?: (data: PasajeroFormData) => void | Promise<void>
  onCancel: () => void
}

// ============================================
// ETIQUETAS
// ============================================

const LABELS: Record<PasajeroCampo, string> = {
  ng: "NG",
  os: "Orden de servicio",
  rut: "RUT",
  hora: "Hora programada",
  fecha: "Fecha programada",
  grupo: "Grupo",
  motivo: "Motivo",
  origen: "Dirección de origen",
  destino: "Dirección de destino",
  pasajero: "Nombre completo",
  telefono: "Teléfono",
  solicitante: "Solicitante",
  centro_costo: "Centro de costo",
  nota_central: "Nota para la central",
  nota_conductor: "Nota para el conductor",
}

// ============================================
// PLACEHOLDERS
// ============================================

const PLACEHOLDERS: Record<PasajeroCampo, string> = {
  ng: "Ingresar NG",
  os: "Ingresar orden de servicio",
  rut: "12345678-9",
  hora: "",
  fecha: "",
  grupo: "Ingresar grupo",
  motivo: "Ingresar motivo del traslado",
  origen: "Buscar dirección de origen",
  destino: "Buscar dirección de destino",
  pasajero: "Ingresar nombre completo",
  telefono: "+56912345678",
  solicitante: "Ingresar solicitante",
  centro_costo: "Ingresar centro de costo",
  nota_central: "Ingresar nota para la central",
  nota_conductor: "Ingresar nota para el conductor",
}

// ============================================
// SECCIONES DEL FORMULARIO
// ============================================

const CAMPOS_PERSONALES: PasajeroCampo[] = [
  "rut",
  "pasajero",
  "telefono",
  "grupo",
]

const CAMPOS_DIRECCIONES: PasajeroCampo[] = ["origen", "destino"]

const CAMPOS_PROGRAMACION: PasajeroCampo[] = ["ng", "os", "fecha", "hora"]

const CAMPOS_COMPLEMENTARIOS: PasajeroCampo[] = [
  "solicitante",
  "centro_costo",
  "motivo",
  "nota_central",
  "nota_conductor",
]

const CAMPOS_TEXTAREA: PasajeroCampo[] = [
  "motivo",
  "nota_central",
  "nota_conductor",
]

// ============================================
// COMPONENTE
// ============================================

export function PasajeroForm({
  campos,
  claveBusqueda,
  datosIniciales = {},
  modo = "crear",
  guardando = false,
  puedeGuardar = false,
  onSubmit,
  onCancel,
}: PasajeroFormProps) {
  const [formData, setFormData] = useState<PasajeroFormData>(datosIniciales)

  const [errores, setErrores] = useState<
    Partial<Record<PasajeroCampo, string>>
  >({})

  const [errorGeneral, setErrorGeneral] = useState<string | null>(null)

  const [enviando, setEnviando] = useState(false)

  const ocupado = guardando || enviando

  // ============================================
  // CONFIGURACIÓN DINÁMICA
  // ============================================

  function esVisible(campo: PasajeroCampo): boolean {
    return campo === claveBusqueda || campos[campo]?.visible === true
  }

  function esRequerido(campo: PasajeroCampo): boolean {
    return campo === claveBusqueda || campos[campo]?.requerido === true
  }

  function tieneCamposVisibles(lista: PasajeroCampo[]): boolean {
    return lista.some(esVisible)
  }

  // ============================================
  // ACTUALIZAR CAMPOS
  // ============================================

  function actualizarCampo<K extends PasajeroCampo>(
    campo: K,
    valor: PasajeroFormData[K]
  ) {
    setFormData((anterior) => ({
      ...anterior,
      [campo]: valor,
    }))

    setErrores((anterior) => ({
      ...anterior,
      [campo]: undefined,
    }))

    setErrorGeneral(null)
  }

  // ============================================
  // VALIDACIONES
  // ============================================

  function validarFormulario(): boolean {
    const nuevosErrores: Partial<Record<PasajeroCampo, string>> = {}

    for (const campo of CAMPOS_SERVICIO) {
      if (!esVisible(campo)) continue

      // Validar direcciones georreferenciadas.

      if (campo === "origen" || campo === "destino") {
        const direccion = formData[campo]

        if (!direccion) {
          if (esRequerido(campo)) {
            nuevosErrores[campo] =
              `Debes seleccionar una ${LABELS[campo].toLowerCase()} válida.`
          }

          continue
        }

        if (
          !direccion.direccion.trim() ||
          !coordenadasValidas({
            latitude: direccion.latitud,
            longitude: direccion.longitud,
          })
        ) {
          nuevosErrores[campo] = "La dirección no tiene coordenadas válidas."
        }

        continue
      }

      // Validar campos tradicionales.

      const valor = formData[campo]?.trim() ?? ""

      if (esRequerido(campo) && !valor) {
        nuevosErrores[campo] = `${LABELS[campo]} es obligatorio.`
      }
    }

    setErrores(nuevosErrores)

    return Object.keys(nuevosErrores).length === 0
  }

  // ============================================
  // ENVÍO DEL FORMULARIO
  // ============================================

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()

    if (ocupado || !puedeGuardar || !onSubmit) {
      return
    }

    setErrorGeneral(null)

    if (!validarFormulario()) return

    const datos: PasajeroFormData = {}

    for (const campo of CAMPOS_SERVICIO) {
      if (!esVisible(campo)) continue

      // Conservar el objeto completo de la dirección.

      if (campo === "origen" || campo === "destino") {
        datos[campo] = formData[campo] ?? null
        continue
      }

      // Normalizar campos de texto.

      datos[campo] = formData[campo]?.trim() ?? ""
    }

    try {
      setEnviando(true)

      await onSubmit(datos)
    } catch (error) {
      setErrorGeneral(
        error instanceof Error
          ? error.message
          : "No se pudo guardar el pasajero."
      )
    } finally {
      setEnviando(false)
    }
  }

  // ============================================
  // TIPO DE INPUT
  // ============================================

  function obtenerTipoInput(campo: PasajeroCampo): string {
    switch (campo) {
      case "telefono":
        return "tel"

      case "fecha":
        return "date"

      case "hora":
        return "time"

      default:
        return "text"
    }
  }

  // ============================================
  // RENDER DINÁMICO DE CAMPOS
  // ============================================

  function renderCampo(campo: PasajeroCampo) {
    if (!esVisible(campo)) return null

    const requerido = esRequerido(campo)
    const error = errores[campo]

    // ============================================
    // DIRECCIONES GEORREFERENCIADAS
    // ============================================

    if (campo === "origen" || campo === "destino") {
      return (
        <div key={campo} className="space-y-2 md:col-span-2">
          <AddressAutocomplete
            label={LABELS[campo]}
            placeholder={PLACEHOLDERS[campo]}
            value={formData[campo] ?? null}
            onChange={(direccion) => actualizarCampo(campo, direccion)}
            required={requerido}
            disabled={ocupado}
          />

          {error && <p className="text-xs text-destructive">{error}</p>}
        </div>
      )
    }

    // ============================================
    // CAMPOS TRADICIONALES
    // ============================================

    const esClave = campo === claveBusqueda
    const esTextarea = CAMPOS_TEXTAREA.includes(campo)

    return (
      <div
        key={campo}
        className={esTextarea ? "space-y-2 md:col-span-2" : "space-y-2"}
      >
        <Label htmlFor={`pasajero-${campo}`}>
          {LABELS[campo]}

          {requerido && <span className="ml-1 text-destructive">*</span>}
        </Label>

        {esTextarea ? (
          <Textarea
            id={`pasajero-${campo}`}
            name={campo}
            value={formData[campo] ?? ""}
            placeholder={PLACEHOLDERS[campo]}
            disabled={ocupado}
            required={requerido}
            aria-invalid={Boolean(error)}
            rows={3}
            onChange={(event) => actualizarCampo(campo, event.target.value)}
          />
        ) : (
          <Input
            id={`pasajero-${campo}`}
            name={campo}
            type={obtenerTipoInput(campo)}
            value={formData[campo] ?? ""}
            placeholder={PLACEHOLDERS[campo]}
            disabled={ocupado}
            required={requerido}
            aria-invalid={Boolean(error)}
            autoComplete="off"
            onChange={(event) => actualizarCampo(campo, event.target.value)}
          />
        )}

        {esClave && (
          <p className="text-xs text-muted-foreground">
            Clave de búsqueda del pasajero.
          </p>
        )}

        {error && <p className="text-xs text-destructive">{error}</p>}
      </div>
    )
  }

  // ============================================
  // RENDER PRINCIPAL
  // ============================================

  return (
    <form onSubmit={handleSubmit} className="space-y-6 px-16" noValidate>
      {/* INFORMACIÓN PERSONAL */}

      {tieneCamposVisibles(CAMPOS_PERSONALES) && (
        <section className="rounded-xl border bg-card">
          <div className="flex items-center gap-3 border-b p-4">
            <div className="flex size-10 items-center justify-center rounded-lg bg-muted">
              <User className="size-5 text-muted-foreground" />
            </div>

            <div>
              <h3 className="font-semibold">Información del pasajero</h3>

              <p className="text-sm text-muted-foreground">
                Datos de identificación y contacto.
              </p>
            </div>
          </div>

          <div className="grid gap-4 p-4 md:grid-cols-2">
            {CAMPOS_PERSONALES.map(renderCampo)}
          </div>
        </section>
      )}

      {/* DIRECCIONES */}

      {tieneCamposVisibles(CAMPOS_DIRECCIONES) && (
        <section className="rounded-xl border bg-card">
          <div className="flex items-center gap-3 border-b p-4">
            <div className="flex size-10 items-center justify-center rounded-lg bg-muted">
              <MapPin className="size-5 text-muted-foreground" />
            </div>

            <div>
              <h3 className="font-semibold">Direcciones</h3>

              <p className="text-sm text-muted-foreground">
                Información de origen y destino.
              </p>
            </div>
          </div>

          <div className="grid gap-4 p-4 md:grid-cols-2">
            {CAMPOS_DIRECCIONES.map(renderCampo)}
          </div>
        </section>
      )}

      {/* PROGRAMACIÓN */}

      {tieneCamposVisibles(CAMPOS_PROGRAMACION) && (
        <section className="rounded-xl border bg-card">
          <div className="flex items-center gap-3 border-b p-4">
            <div className="flex size-10 items-center justify-center rounded-lg bg-muted">
              <Calendar className="size-5 text-muted-foreground" />
            </div>

            <div>
              <h3 className="font-semibold">Datos de programación</h3>

              <p className="text-sm text-muted-foreground">
                Información definida por el modelo de carga.
              </p>
            </div>
          </div>

          <div className="grid gap-4 p-4 md:grid-cols-2">
            {CAMPOS_PROGRAMACION.map(renderCampo)}
          </div>
        </section>
      )}

      {/* INFORMACIÓN COMPLEMENTARIA */}

      {tieneCamposVisibles(CAMPOS_COMPLEMENTARIOS) && (
        <section className="rounded-xl border bg-card">
          <div className="flex items-center gap-3 border-b p-4">
            <div className="flex size-10 items-center justify-center rounded-lg bg-muted">
              <Note className="size-5 text-muted-foreground" />
            </div>

            <div>
              <h3 className="font-semibold">Información complementaria</h3>

              <p className="text-sm text-muted-foreground">
                Datos adicionales requeridos por el modelo.
              </p>
            </div>
          </div>

          <div className="grid gap-4 p-4 md:grid-cols-2">
            {CAMPOS_COMPLEMENTARIOS.map(renderCampo)}
          </div>
        </section>
      )}

      {/* ERROR GENERAL */}

      {errorGeneral && (
        <div className="rounded-lg border border-destructive/30 bg-destructive/5 p-4">
          <p className="text-sm text-destructive">{errorGeneral}</p>
        </div>
      )}

      {/* ACCIONES */}

      <div className="flex items-center justify-end gap-3">
        <Button
          type="button"
          variant="outline"
          disabled={ocupado}
          onClick={onCancel}
        >
          Cancelar
        </Button>

        <Button type="submit" disabled={ocupado || !puedeGuardar || !onSubmit}>
          {ocupado ? (
            <SpinnerGap className="size-4 animate-spin" />
          ) : (
            <FloppyDisk className="size-4" />
          )}

          {ocupado
            ? "Guardando..."
            : modo === "editar"
              ? "Guardar cambios"
              : "Guardar pasajero"}
        </Button>
      </div>
    </form>
  )
}
