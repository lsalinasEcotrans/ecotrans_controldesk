"use client"

import Link from "next/link"
import { useEffect, useRef, useState } from "react"
import { useParams, usePathname, useRouter } from "next/navigation"
import useSWR from "swr"
import {
  ArrowLeft,
  CheckCircle,
  FileXls,
  UploadSimple,
  WarningCircle,
} from "@phosphor-icons/react"

import { useUser } from "@/components/user-provider"
import { AddressAutocomplete } from "@/components/ghost/address-autocomplete"
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Progress } from "@/components/ui/progress"
import { Skeleton } from "@/components/ui/skeleton"
import { Spinner } from "@/components/ui/spinner"
import { notify } from "@/lib/toast"
import {
  coordenadasValidas,
  fetchGhostAutocomplete,
  resolverDireccion,
} from "@/services/ghost/ghost-api"
import type { DireccionGeorreferenciada } from "@/services/ghost/types"

import { useActualizarPasajeros } from "../../../hooks/use-pasajeros"
import {
  consultarPasajeros,
  crearPasajero,
  rutaApiPasajeros,
  type DatosPasajero,
} from "../../../services/pasajeros-api"

const RECURSO = "cargas.gestion-cargas"
const DIRECCIONES = ["origen", "destino"] as const
const ETAPAS = [
  "Cargar archivo",
  "Validar y revisar datos",
  "Importar pasajeros",
]
const FILTROS = [
  {
    id: "todos",
    label: "Todos",
    resumen: "Total de registros",
    tono: "text-foreground",
  },
  {
    id: "listos",
    label: "Listos",
    resumen: "Listos para importar",
    tono: "text-emerald-700 dark:text-emerald-400",
  },
  {
    id: "pendientes",
    label: "Pendientes de revisión",
    resumen: "Pendientes de revisión",
    tono: "text-amber-700 dark:text-amber-400",
  },
  {
    id: "errores",
    label: "Con errores",
    resumen: "Registros con errores",
    tono: "text-destructive",
  },
  {
    id: "guardados",
    label: "Guardados",
    resumen: "Registros guardados",
    tono: "text-emerald-700 dark:text-emerald-400",
  },
] as const

type Filtro = (typeof FILTROS)[number]["id"]
type Fase = "analizando" | "guardando" | "actualizando" | null
type ProgresoImportacion = {
  total: number
  procesadas: number
  guardadas: number
  fallidas: number
  actual: string
}

function etiquetaCampo(campo: string) {
  if (campo === "rut") return "RUT"
  if (campo === "ng" || campo === "os") return campo.toUpperCase()
  const texto = campo.replaceAll("_", " ")
  return texto.charAt(0).toUpperCase() + texto.slice(1)
}

type CampoDireccion = (typeof DIRECCIONES)[number]
type Configuracion = {
  campo_clave: string
  campos: Record<string, { requerido: boolean }>
}
type Fila = {
  numero: number
  datos: Record<string, string>
  error?: string
  duplicado_id?: number
}
type VistaPrevia = Configuracion & { filas: Fila[] }
type Direcciones = Partial<Record<CampoDireccion, DireccionGeorreferenciada>>

function normalizarDireccion(texto: string) {
  return texto.trim().replace(/\s+/g, " ").toLocaleLowerCase("es-CL")
}

async function confirmarDireccionesPersonalizadas(vista: VistaPrevia) {
  const confirmadas: Record<number, Direcciones> = {}
  const consultas = new Map<string, DireccionGeorreferenciada | null>()

  for (const fila of vista.filas) {
    if (fila.error) continue

    for (const campo of DIRECCIONES) {
      const texto = fila.datos[campo]?.trim()
      if (!vista.campos[campo] || !texto || texto.length < 3) continue

      const clave = normalizarDireccion(texto)
      if (!consultas.has(clave)) {
        let direccion: DireccionGeorreferenciada | null = null
        try {
          const { searchResults } = await fetchGhostAutocomplete(texto)
          const coincidencias = searchResults.filter(
            (resultado) =>
              resultado.customAddressID != null &&
              normalizarDireccion(resultado.address) === clave
          )
          if (
            coincidencias.length === 1 &&
            coordenadasValidas(coincidencias[0].fullAddress?.coordinate)
          ) {
            direccion = await resolverDireccion(coincidencias[0])
          }
        } catch {
          // Las direcciones sin resolver quedan disponibles para revisión manual.
        }
        consultas.set(clave, direccion)
      }

      const direccion = consultas.get(clave)
      if (direccion) (confirmadas[fila.numero] ??= {})[campo] = direccion
    }
  }

  return confirmadas
}

export default function ImportarPasajerosPage() {
  const { modeloId: id } = useParams<{ modeloId: string }>()
  const modeloId = Number(id)
  const rutaPasajeros = `/dashboard/cargas/gestion-cargas/${modeloId}/pasajeros`
  const router = useRouter()
  const pathname = usePathname()
  const { user, loading, hasPermiso } = useUser()
  const puedeVer = hasPermiso(RECURSO, "VER")
  const puedeEjecutar = hasPermiso(RECURSO, "EJECUTAR")
  const sesionExterna = user?.api_externa === true
  const modeloValido = Number.isSafeInteger(modeloId) && modeloId > 0
  const endpoint = `${rutaApiPasajeros(modeloId)}/importacion/vista-previa`
  const habilitado = !loading && puedeVer && puedeEjecutar && modeloValido
  const {
    data: config,
    error: errorConfig,
    isLoading,
  } = useSWR<Configuracion>(
    habilitado ? endpoint : null,
    consultarPasajeros<Configuracion>
  )
  const [archivo, setArchivo] = useState<File | null>(null)
  const [vista, setVista] = useState<VistaPrevia | null>(null)
  const [revisando, setRevisando] = useState<number | null>(null)
  const [direcciones, setDirecciones] = useState<Record<number, Direcciones>>(
    {}
  )
  const [resultados, setResultados] = useState<
    Record<number, { guardado: boolean; mensaje: string }>
  >({})
  const [fase, setFase] = useState<Fase>(null)
  const [errorArchivo, setErrorArchivo] = useState<string | null>(null)
  const [errorActualizacion, setErrorActualizacion] = useState(false)
  const [progreso, setProgreso] = useState<ProgresoImportacion | null>(null)
  const [filtro, setFiltro] = useState<Filtro>("todos")
  const inputArchivo = useRef<HTMLInputElement>(null)
  const enCurso = useRef(false)
  const ocupado = fase !== null
  const guardando = fase === "guardando" || fase === "actualizando"
  const etapaActual = progreso ? 3 : vista || archivo ? 2 : 1
  const actualizar = useActualizarPasajeros(modeloId)

  useEffect(() => {
    if (!loading && !puedeVer) {
      router.replace(
        `/dashboard/sin-acceso?from=${encodeURIComponent(pathname)}`
      )
    }
  }, [loading, puedeVer, pathname, router])

  useEffect(() => {
    if (!guardando) return
    const advertir = (event: BeforeUnloadEvent) => {
      event.preventDefault()
      event.returnValue = true
    }
    window.addEventListener("beforeunload", advertir)
    return () => window.removeEventListener("beforeunload", advertir)
  }, [guardando])

  if (!loading && !puedeVer) return null

  function estadoFila(fila: Fila) {
    if (fila.error) return fila.error
    const faltan = Object.entries(vista?.campos ?? {}).some(
      ([campo, valor]) =>
        valor.requerido &&
        campo !== "origen" &&
        campo !== "destino" &&
        !fila.datos[campo]
    )
    if (faltan) return "Faltan campos obligatorios"
    const faltaDireccion = DIRECCIONES.some(
      (campo) =>
        (fila.datos[campo] || vista?.campos[campo]?.requerido) &&
        !direcciones[fila.numero]?.[campo]
    )
    return faltaDireccion ? "Confirmar direcciones" : null
  }

  const listas =
    vista?.filas.filter(
      (fila) => !resultados[fila.numero]?.guardado && !estadoFila(fila)
    ) ?? []

  const filasConEstado = (vista?.filas ?? []).map((fila) => {
    const estado = estadoFila(fila)
    const resultado = resultados[fila.numero]
    if (resultado?.guardado)
      return {
        fila,
        categoria: "guardados" as const,
        etiqueta: "Guardado correctamente",
      }
    if (resultado)
      return {
        fila,
        categoria: "errores" as const,
        etiqueta: "Error de guardado",
        detalle: resultado.mensaje,
      }
    if (fila.error)
      return {
        fila,
        categoria: "errores" as const,
        etiqueta: fila.duplicado_id
          ? "Pasajero duplicado"
          : "Error de validación",
        detalle: fila.error,
      }
    if (estado === "Confirmar direcciones")
      return {
        fila,
        categoria: "pendientes" as const,
        etiqueta: "Pendiente de confirmar direcciones",
      }
    if (estado) return { fila, categoria: "errores" as const, etiqueta: estado }
    return {
      fila,
      categoria: "listos" as const,
      etiqueta: "Listo para importar",
    }
  })
  const contadores = {
    todos: filasConEstado.length,
    listos: 0,
    pendientes: 0,
    errores: 0,
    guardados: 0,
  }
  for (const { categoria } of filasConEstado) contadores[categoria]++

  const visibles = filasConEstado.filter(
    ({ fila, categoria }) =>
      filtro === "todos" || filtro === categoria || revisando === fila.numero
  )
  const porcentaje = progreso?.total
    ? Math.round((progreso.procesadas / progreso.total) * 100)
    : 0
  const reintentos = listas.filter(
    (fila) => resultados[fila.numero]?.guardado === false
  )

  async function revisarArchivo() {
    if (!habilitado || !archivo || enCurso.current) return
    enCurso.current = true
    setFase("analizando")
    setErrorArchivo(null)
    try {
      const body = new FormData()
      body.set("archivo", archivo)
      const previa = await consultarPasajeros<VistaPrevia>(endpoint, {
        method: "POST",
        body,
      })
      const confirmadas = sesionExterna
        ? await confirmarDireccionesPersonalizadas(previa)
        : {}
      setDirecciones(confirmadas)
      setVista(previa)
      setResultados({})
      setProgreso(null)
      setErrorActualizacion(false)
      setFiltro("todos")
      setRevisando(null)
    } catch (error) {
      const mensaje =
        error instanceof Error ? error.message : "No se pudo leer el Excel."
      setErrorArchivo(mensaje)
      notify.error(mensaje)
    } finally {
      enCurso.current = false
      setFase(null)
    }
  }

  async function guardarFilas(filas: Fila[]) {
    if (!habilitado || enCurso.current || !filas.length) return
    enCurso.current = true
    setFase("guardando")
    setErrorActualizacion(false)
    const total = filas.length
    let procesadas = 0
    let guardadas = 0
    let fallidas = 0
    setProgreso({ total, procesadas, guardadas, fallidas, actual: "" })

    try {
      for (const fila of filas) {
        const actual =
          fila.datos.pasajero ||
          fila.datos[vista?.campo_clave ?? ""] ||
          `Fila ${fila.numero}`
        setProgreso({ total, procesadas, guardadas, fallidas, actual })
        const datos: DatosPasajero = { ...fila.datos }
        for (const campo of DIRECCIONES) {
          delete datos[campo]
          const direccion = direcciones[fila.numero]?.[campo]
          if (direccion) datos[campo] = direccion
        }

        try {
          await crearPasajero(modeloId, { datos })
          guardadas++
          setResultados((anteriores) => ({
            ...anteriores,
            [fila.numero]: { guardado: true, mensaje: "Guardado" },
          }))
        } catch (error) {
          fallidas++
          const mensaje =
            error instanceof Error ? error.message : "No se pudo guardar"
          setResultados((anteriores) => ({
            ...anteriores,
            [fila.numero]: { guardado: false, mensaje },
          }))
        }
        procesadas++
        setProgreso({ total, procesadas, guardadas, fallidas, actual })
      }
      if (guardadas) {
        setFase("actualizando")
        try {
          await actualizar()
        } catch {
          setErrorActualizacion(true)
          notify.error(
            "Los pasajeros se guardaron, pero el listado no se pudo actualizar."
          )
        }
      }
      if (!fallidas) {
        notify.success(`Pasajeros guardados: ${guardadas} de ${total}`)
      } else if (guardadas) {
        notify.warning(
          `Se guardaron ${guardadas} pasajeros. Fallaron ${fallidas} filas.`
        )
      } else {
        notify.error("No se pudo guardar ninguna de las filas seleccionadas.")
      }
    } finally {
      enCurso.current = false
      setFase(null)
    }
  }

  return (
    <div className="space-y-6 p-6">
      <header className="flex items-start gap-3">
        {ocupado ? (
          <Button
            variant="outline"
            size="icon"
            aria-label="Volver a pasajeros"
            disabled
          >
            <ArrowLeft />
          </Button>
        ) : (
          <Button
            variant="outline"
            size="icon"
            nativeButton={false}
            aria-label="Volver a pasajeros"
            render={
              <Link
                href={
                  modeloValido
                    ? rutaPasajeros
                    : "/dashboard/cargas/gestion-cargas"
                }
              />
            }
          >
            <ArrowLeft />
          </Button>
        )}
        <div className="min-w-0">
          <h1 className="text-2xl font-semibold">Importar pasajeros</h1>
          <p className="text-sm text-muted-foreground">
            Carga un Excel, revisa los datos y registra los pasajeros del
            modelo.
          </p>
        </div>
      </header>

      <ol
        aria-label="Etapas de importación"
        className="grid gap-2 sm:grid-cols-3"
      >
        {ETAPAS.map((etiqueta, indice) => {
          const numero = indice + 1
          const completa =
            numero < etapaActual ||
            (numero === 3 &&
              progreso !== null &&
              !ocupado &&
              progreso.fallidas === 0 &&
              contadores.guardados === contadores.todos)
          const activa = numero === etapaActual && !completa
          return (
            <li
              key={etiqueta}
              aria-current={activa ? "step" : undefined}
              className={`flex items-center gap-2 rounded-lg border px-3 py-2.5 text-sm ${activa ? "border-primary/40 bg-accent font-medium" : "bg-card"}`}
            >
              {completa ? (
                <CheckCircle
                  weight="fill"
                  className="size-5 shrink-0 text-emerald-700 dark:text-emerald-400"
                />
              ) : (
                <span className="grid size-5 shrink-0 place-items-center rounded-full bg-muted text-xs">
                  {numero}
                </span>
              )}
              <span>
                {etiqueta}
                <span className="sr-only">
                  {" "}
                  ({completa ? "completada" : activa ? "en curso" : "pendiente"}
                  )
                </span>
              </span>
            </li>
          )
        })}
      </ol>

      {(loading || isLoading) && (
        <section
          className="space-y-4 rounded-xl border bg-card p-4"
          aria-busy="true"
        >
          <div role="status" className="flex items-center gap-3">
            <Spinner aria-hidden="true" />
            <div>
              <p className="text-sm font-medium">
                Cargando configuración del modelo
              </p>
              <p className="text-sm text-muted-foreground">
                Obteniendo los campos y requisitos de importación
              </p>
            </div>
          </div>
          <div className="space-y-3" aria-hidden="true">
            <Skeleton className="h-16 w-full motion-reduce:animate-none" />
            <Skeleton className="h-4 w-2/3 motion-reduce:animate-none" />
          </div>
        </section>
      )}
      {!loading && (!habilitado || errorConfig) && (
        <Alert variant="destructive">
          <WarningCircle />
          <AlertTitle>No se pudo cargar la configuración</AlertTitle>
          <AlertDescription>
            {errorConfig?.message ??
              (modeloValido
                ? "Esta acción requiere el permiso EJECUTAR."
                : "Modelo inválido.")}
          </AlertDescription>
        </Alert>
      )}

      {habilitado && config && (
        <section
          aria-labelledby="archivo-titulo"
          className="space-y-4 rounded-xl border bg-card p-4 sm:p-5"
        >
          <div className="flex flex-wrap items-center gap-3 rounded-lg border bg-muted/30 p-3">
            <div className="grid size-10 shrink-0 place-items-center rounded-lg bg-emerald-500/10 text-emerald-700 dark:text-emerald-400">
              <FileXls className="size-6" />
            </div>
            <div className="min-w-0 flex-1">
              <h2
                id="archivo-titulo"
                className="text-sm font-semibold break-all"
              >
                {archivo?.name ?? "Archivo Excel"}
              </h2>
              <p className="text-xs text-muted-foreground">
                {archivo
                  ? `${new Intl.NumberFormat("es-CL", { maximumFractionDigits: 1 }).format(archivo.size / 1024)} KB · `
                  : ""}
                Formato .xlsx
              </p>
            </div>
            <Label htmlFor="archivo-pasajeros" className="sr-only">
              Archivo Excel (.xlsx)
            </Label>
            <Input
              ref={inputArchivo}
              id="archivo-pasajeros"
              type="file"
              accept=".xlsx"
              className="hidden"
              disabled={ocupado}
              onChange={(event) => {
                setArchivo(event.target.files?.[0] ?? null)
                setVista(null)
                setProgreso(null)
                setErrorArchivo(null)
                setErrorActualizacion(false)
              }}
            />
            <Button
              type="button"
              variant="outline"
              disabled={ocupado}
              onClick={() => inputArchivo.current?.click()}
            >
              <UploadSimple />{" "}
              {archivo ? "Cambiar archivo" : "Seleccionar archivo"}
            </Button>
          </div>

          <div className="space-y-2">
            <p className="text-sm font-medium">
              Encabezados de la primera hoja
            </p>
            <div className="flex flex-wrap gap-2">
              {Object.entries(config.campos).map(([campo, valor]) => (
                <Badge
                  key={campo}
                  variant={valor.requerido ? "default" : "secondary"}
                >
                  {campo}
                  {valor.requerido ? " *" : ""}
                </Badge>
              ))}
            </div>
            <p className="text-xs text-muted-foreground">
              * Obligatorio. Usa formato texto para la columna{" "}
              <strong>{config.campo_clave}</strong>.
            </p>
          </div>

          <Button onClick={revisarArchivo} disabled={!archivo || ocupado}>
            Analizar archivo
          </Button>
          {fase === "analizando" && (
            <div
              className="space-y-3 rounded-lg border bg-muted/25 p-3"
              aria-busy="true"
            >
              <div className="flex items-center gap-3" role="status">
                <Spinner aria-hidden="true" />
                <div>
                  <p className="text-sm font-medium">
                    Analizando archivo Excel
                  </p>
                  <p className="text-xs text-muted-foreground">
                    Validando encabezados, campos obligatorios y pasajeros
                    duplicados
                  </p>
                </div>
              </div>
              <Progress
                value={null}
                aria-label="Análisis del Excel en curso"
                className="**:data-[slot=progress-indicator]:w-1/3 **:data-[slot=progress-indicator]:animate-pulse motion-reduce:**:data-[slot=progress-indicator]:animate-none"
              />
            </div>
          )}
          {errorArchivo && (
            <Alert variant="destructive">
              <WarningCircle />
              <AlertTitle>No se pudo analizar el archivo</AlertTitle>
              <AlertDescription>{errorArchivo}</AlertDescription>
            </Alert>
          )}
        </section>
      )}

      {habilitado && vista && (
        <section aria-labelledby="revision-titulo" className="space-y-4">
          <h2 id="revision-titulo" className="text-lg font-semibold">
            Validar y revisar datos
          </h2>
          <dl className="grid grid-cols-2 gap-2 sm:grid-cols-5">
            {FILTROS.map(({ id, resumen, tono }) => (
              <div key={id} className="rounded-lg border bg-card p-3">
                <dt className="text-xs text-muted-foreground">{resumen}</dt>
                <dd
                  className={`mt-1 text-xl font-semibold tabular-nums ${tono}`}
                >
                  {contadores[id]}
                </dd>
              </div>
            ))}
          </dl>

          {progreso && (
            <div
              className={`space-y-3 rounded-xl border bg-card p-4 ${!ocupado && progreso.fallidas ? (progreso.guardadas ? "border-amber-500/50" : "border-destructive/50") : ""}`}
              aria-busy={guardando}
            >
              <div
                role="status"
                aria-live="polite"
                className="flex min-w-0 items-center gap-3"
              >
                {guardando ? (
                  <Spinner aria-hidden="true" />
                ) : progreso.fallidas ? (
                  <WarningCircle
                    className={`size-5 shrink-0 ${progreso.guardadas ? "text-amber-700 dark:text-amber-400" : "text-destructive"}`}
                  />
                ) : (
                  <CheckCircle className="size-5 shrink-0 text-emerald-700 dark:text-emerald-400" />
                )}
                <div className="min-w-0">
                  <p className="text-sm font-semibold">
                    {fase === "actualizando"
                      ? "Actualizando el listado"
                      : fase === "guardando"
                        ? "Importando pasajeros"
                        : progreso.fallidas === 0
                          ? "Importación finalizada"
                          : progreso.guardadas
                            ? "Importación finalizada con errores"
                            : "No se guardaron pasajeros"}
                  </p>
                  {fase === "guardando" && progreso.actual && (
                    <p className="text-xs wrap-break-word text-muted-foreground">
                      Procesando {progreso.actual}
                    </p>
                  )}
                </div>
              </div>
              <Progress
                value={porcentaje}
                aria-label="Progreso de importación"
              />
              <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs tabular-nums">
                <span className="font-medium">
                  {porcentaje}% · {progreso.procesadas} de {progreso.total}{" "}
                  procesados
                </span>
                <span className="text-emerald-700 dark:text-emerald-400">
                  {progreso.guardadas} guardados
                </span>
                <span className="text-destructive">
                  {progreso.fallidas} fallidos
                </span>
                {guardando && (
                  <span>{progreso.total - progreso.procesadas} pendientes</span>
                )}
              </div>
              {guardando && (
                <p className="text-xs text-muted-foreground">
                  Mantén la página abierta hasta que termine la importación.
                </p>
              )}
              {errorActualizacion && (
                <p role="alert" className="text-sm text-destructive">
                  El listado no se pudo actualizar después del guardado.
                </p>
              )}
              {!ocupado && (
                <div className="flex flex-wrap items-center justify-between gap-3 border-t pt-3">
                  <p className="text-sm text-muted-foreground">
                    {reintentos.length > 0
                      ? "Puedes revisar y reintentar las filas con errores antes de volver."
                      : listas.length > 0 || contadores.pendientes > 0
                        ? "Aún hay filas por importar o revisar. Puedes continuar aquí o volver al listado."
                        : "Vuelve al listado para consultar los pasajeros guardados."}
                  </p>
                  <Button
                    nativeButton={false}
                    render={<Link href={rutaPasajeros} />}
                  >
                    <ArrowLeft aria-hidden="true" />
                    Volver a pasajeros
                  </Button>
                </div>
              )}
            </div>
          )}

          <div className="flex flex-wrap items-center justify-between gap-3">
            <div
              role="group"
              aria-label="Filtrar registros"
              className="flex flex-wrap gap-1"
            >
              {FILTROS.map(({ id, label }) => (
                <Button
                  key={id}
                  size="sm"
                  variant={filtro === id ? "secondary" : "ghost"}
                  aria-pressed={filtro === id}
                  disabled={ocupado}
                  onClick={() => setFiltro(id)}
                >
                  {label}
                </Button>
              ))}
            </div>
            <div className="flex flex-wrap gap-2">
              {reintentos.length > 0 && (
                <Button
                  variant="outline"
                  disabled={ocupado}
                  onClick={() => guardarFilas(reintentos)}
                >
                  Reintentar fallidos ({reintentos.length})
                </Button>
              )}
              <Button
                onClick={() => guardarFilas(listas)}
                disabled={ocupado || listas.length === 0}
              >
                Importar filas listas ({listas.length})
              </Button>
            </div>
          </div>

          {visibles.length === 0 && (
            <p
              role="status"
              className="rounded-lg border p-6 text-center text-sm text-muted-foreground"
            >
              {vista.filas.length === 0
                ? "El archivo no contiene filas de pasajeros."
                : "No hay registros para este filtro."}
            </p>
          )}
          {visibles.length > 0 && (
            <ul className="divide-y rounded-xl border bg-card">
              {visibles.map(({ fila, categoria, etiqueta, detalle }) => {
                const abierta = revisando === fila.numero
                const tono = FILTROS.find(({ id }) => id === categoria)?.tono
                return (
                  <li key={fila.numero} className="p-3 sm:px-4">
                    <div className="grid items-center gap-2 sm:grid-cols-[5rem_minmax(0,1fr)_minmax(9rem,auto)_auto]">
                      <span className="text-xs text-muted-foreground tabular-nums">
                        Fila {fila.numero}
                      </span>
                      <div className="min-w-0">
                        <p className="text-sm font-medium wrap-break-word">
                          {fila.datos.pasajero || "Sin nombre en el Excel"}
                        </p>
                        <p className="text-xs wrap-break-word text-muted-foreground">
                          {etiquetaCampo(vista.campo_clave)} ·{" "}
                          {fila.datos[vista.campo_clave] || "—"}
                        </p>
                      </div>
                      <div>
                        <Badge variant="outline" className={tono}>
                          {etiqueta}
                        </Badge>
                        {detalle && (
                          <p className="mt-1 text-xs wrap-break-word text-muted-foreground">
                            {detalle}
                          </p>
                        )}
                      </div>
                      <div className="flex flex-wrap gap-2 sm:justify-end">
                        {fila.duplicado_id &&
                          (ocupado ? (
                            <Button size="sm" variant="outline" disabled>
                              Ver existente
                            </Button>
                          ) : (
                            <Button
                              size="sm"
                              variant="outline"
                              nativeButton={false}
                              render={
                                <Link
                                  target="_blank"
                                  rel="noopener"
                                  href={`${rutaPasajeros}/${fila.duplicado_id}/editar`}
                                />
                              }
                            >
                              Ver existente
                            </Button>
                          ))}
                        <Button
                          variant="ghost"
                          size="sm"
                          disabled={ocupado}
                          aria-expanded={abierta}
                          onClick={() =>
                            setRevisando(abierta ? null : fila.numero)
                          }
                        >
                          {abierta ? "Cerrar" : "Revisar"}
                        </Button>
                      </div>
                    </div>
                    {abierta && (
                      <div className="mt-3 space-y-4 border-t pt-3">
                        <dl className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                          {Object.keys(vista.campos)
                            .filter(
                              (campo) =>
                                campo !== "origen" && campo !== "destino"
                            )
                            .map((campo) => (
                              <div key={campo} className="min-w-0">
                                <dt className="text-xs text-muted-foreground">
                                  {etiquetaCampo(campo)}
                                </dt>
                                <dd className="text-sm wrap-break-word">
                                  {fila.datos[campo] || "—"}
                                </dd>
                              </div>
                            ))}
                        </dl>
                        {!sesionExterna &&
                          !fila.error &&
                          categoria !== "guardados" &&
                          DIRECCIONES.some((campo) => vista.campos[campo]) && (
                            <Alert>
                              <WarningCircle />
                              <AlertTitle>
                                Se requiere una sesión activa en Autocab
                              </AlertTitle>
                              <AlertDescription>
                                Inicia sesión en Autocab para confirmar las
                                direcciones.
                              </AlertDescription>
                            </Alert>
                          )}
                        <div className="grid gap-4 sm:grid-cols-2">
                          {DIRECCIONES.filter(
                            (campo) => vista.campos[campo]
                          ).map((campo) => {
                            const direccion = direcciones[fila.numero]?.[campo]
                            const requiereConfirmacion =
                              vista.campos[campo].requerido ||
                              Boolean(fila.datos[campo])
                            return (
                              <div
                                key={campo}
                                className="min-w-0 space-y-2 rounded-lg border p-3"
                              >
                                <p className="text-xs text-muted-foreground">
                                  {etiquetaCampo(campo)} en el Excel
                                </p>
                                <p className="text-sm wrap-break-word">
                                  {fila.datos[campo] || "—"}
                                </p>
                                {direccion && (
                                  <p className="flex items-start gap-1.5 text-xs wrap-break-word text-emerald-700 dark:text-emerald-400">
                                    <CheckCircle className="size-4 shrink-0" />{" "}
                                    Confirmada · {direccion.direccion}
                                  </p>
                                )}
                                {!direccion &&
                                  requiereConfirmacion &&
                                  !fila.error &&
                                  categoria !== "guardados" && (
                                    <p className="text-xs text-amber-700 dark:text-amber-400">
                                      Pendiente de confirmar
                                    </p>
                                  )}
                                {!fila.error && categoria !== "guardados" && (
                                  <AddressAutocomplete
                                    label={
                                      campo === "origen"
                                        ? "Dirección de origen"
                                        : "Dirección de destino"
                                    }
                                    initialText={fila.datos[campo]}
                                    value={direccion ?? null}
                                    required={vista.campos[campo].requerido}
                                    disabled={ocupado || !sesionExterna}
                                    onChange={(seleccion) =>
                                      setDirecciones((actual) => ({
                                        ...actual,
                                        [fila.numero]: {
                                          ...actual[fila.numero],
                                          [campo]: seleccion ?? undefined,
                                        },
                                      }))
                                    }
                                  />
                                )}
                              </div>
                            )
                          })}
                        </div>
                      </div>
                    )}
                  </li>
                )
              })}
            </ul>
          )}
        </section>
      )}
    </div>
  )
}
