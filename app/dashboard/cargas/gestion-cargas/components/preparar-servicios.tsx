"use client"

import { useRef, useState } from "react"
import Link from "next/link"
import { useRouter, useSearchParams } from "next/navigation"
import { ResumenServicios } from "./resumen-servicios"
import {
  ArrowLeft,
  DownloadSimple,
  Database,
  FileXls,
  FloppyDisk,
  MapPin,
  PencilSimple,
  WarningCircle,
} from "@phosphor-icons/react"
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
import { Badge } from "@/components/ui/badge"
import { useModelosCarga } from "@/app/dashboard/sistema/modelos-carga/hooks/use-modelos-carga"
import { descargarFormato } from "@/app/dashboard/sistema/modelos-carga/services/modelos-carga-api"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { notify } from "@/lib/toast"
import { PasajeroEditor } from "../[modeloId]/pasajeros/components/pasajero-editor"
import { consultarPasajeros, rutaApiPasajeros } from "../services/pasajeros-api"
import { useActualizarPasajeros } from "../hooks/use-pasajeros"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Spinner } from "@/components/ui/spinner"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import { AddressAutocomplete } from "@/components/ghost/address-autocomplete"
import {
  validarExcelServicios,
  guardarCargaServicios,
  type VistaServicios,
  type FilaServicio,
} from "../services/servicios-api"
import { confirmarDireccionesAutomaticamente } from "@/services/ghost/ghost-api"
import type { DireccionGeorreferenciada } from "@/services/ghost/types"

function textoCelda(valor: unknown, esHora = false) {
  if (esHora && typeof valor === "string") {
    const hora = /^([01]?\d|2[0-3]):([0-5]\d)(?::[0-5]\d(?:\.\d+)?)?$/.exec(
      valor.trim()
    )
    if (hora) return hora[1].padStart(2, "0") + ":" + hora[2]
  }

  if (typeof valor === "string" || typeof valor === "number")
    return String(valor)
  if (
    valor &&
    typeof valor === "object" &&
    "direccion" in valor &&
    typeof valor.direccion === "string"
  ) {
    return valor.direccion
  }
  return "—"
}

async function confirmarDireccionesExcel(
  vista: VistaServicios,
  previas: Record<string, DireccionGeorreferenciada | null>
) {
  const pendientes = vista.filas.flatMap((fila) =>
    (["origen", "destino"] as const)
      .filter((campo) => vista.fuentes_direccion[campo] === "excel")
      .map((campo) => ({
        clave: `${fila.numero}-${campo}`,
        texto: fila.datos[campo] ?? "",
      }))
      .filter(({ clave }) => !previas[clave])
  )
  return {
    ...previas,
    ...(await confirmarDireccionesAutomaticamente(pendientes)),
  }
}

export function PrepararServicios({
  modeloId,
  puedeEjecutar,
  sesionExterna,
}: {
  modeloId: number
  puedeEjecutar: boolean
  sesionExterna: boolean
}) {
  const router = useRouter()
  const parametros = useSearchParams()
  const cargaUrl = parametros.get("cargaId")
  const [cargaGuardada, setCargaGuardada] = useState<string | null>(null)
  const cargaId =
    cargaGuardada ?? (cargaUrl && /^[1-9]\d*$/.test(cargaUrl) ? cargaUrl : null)
  const guardadoEnCurso = useRef(false)
  const [guardandoCarga, setGuardandoCarga] = useState(false)
  const [archivo, setArchivo] = useState<File | null>(null)
  const [vista, setVista] = useState<VistaServicios | null>(null)
  const [volverImportacion, setVolverImportacion] = useState(false)
  const [ocupado, setOcupado] = useState(false)
  const validando = ocupado && !guardandoCarga
  const [pendienteValidacion, setPendienteValidacion] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [direcciones, setDirecciones] = useState<
    Record<string, DireccionGeorreferenciada | null>
  >({})
  const [direccionActiva, setDireccionActiva] = useState<string | null>(null)

  const [fichaActiva, setFichaActiva] = useState<FilaServicio | null>(null)
  const [confirmarReactivacion, setConfirmarReactivacion] = useState(false)
  const [reactivando, setReactivando] = useState(false)
  const actualizarPasajeros = useActualizarPasajeros(modeloId)

  const selectorArchivo = useRef<HTMLInputElement>(null)
  const [arrastrando, setArrastrando] = useState(false)
  const [descargando, setDescargando] = useState(false)
  const [busqueda, setBusqueda] = useState("")
  const [filtro, setFiltro] = useState("total")
  const { modelos, isLoading: cargandoModelos } = useModelosCarga(
    undefined,
    "cargas"
  )
  const modelo = modelos.find((item) => item.id === modeloId)

  function seleccionarArchivo(nuevo: File | null) {
    if (!puedeEjecutar || ocupado) return
    if (nuevo && !/\.xlsx$/i.test(nuevo.name)) {
      setError("Selecciona un archivo Excel en formato .xlsx.")
      return
    }
    setArchivo(nuevo)
    setVista(null)
    setDirecciones({})
    setDireccionActiva(null)
    setError(null)
    setPendienteValidacion(false)
    setBusqueda("")
    setFiltro("total")
  }

  async function descargar() {
    if (
      !modelo?.tiene_formato_publicado ||
      !puedeEjecutar ||
      descargando ||
      ocupado
    )
      return
    setDescargando(true)
    try {
      await descargarFormato(modeloId, "cargas")
    } catch (fallo) {
      notify.error(
        fallo instanceof Error
          ? fallo.message
          : "No se pudo descargar el formato"
      )
    } finally {
      setDescargando(false)
    }
  }

  async function validar(
    vistaActual = vista,
    direccionesActuales = direcciones
  ) {
    if (!puedeEjecutar || !archivo || ocupado) return
    setOcupado(true)
    setVolverImportacion(false)
    setError(null)
    try {
      const body = new FormData()
      body.set("archivo", archivo)
      const resultado = vistaActual
        ? await validarExcelServicios(modeloId, "revalidar", vistaActual)
        : await validarExcelServicios(modeloId, "vista-previa", body)
      if (sesionExterna && !vistaActual)
        setDirecciones(
          await confirmarDireccionesExcel(resultado, direccionesActuales)
        )
      setVista(resultado)
      setPendienteValidacion(false)
    } catch (fallo) {
      setError(
        fallo instanceof Error ? fallo.message : "No se pudo validar el Excel"
      )
    } finally {
      setOcupado(false)
    }
  }

  function volverAValidar() {
    setFichaActiva(null)
    void validar()
  }

  async function reactivarPasajero() {
    const id = fichaActiva?.pasajero_id
    if (!id || !puedeEjecutar || reactivando) return
    setReactivando(true)
    try {
      await consultarPasajeros(`${rutaApiPasajeros(modeloId)}/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ activo: true }),
      })
      setConfirmarReactivacion(false)
      notify.success("Pasajero reactivado")
      await actualizarPasajeros(id)
      volverAValidar()
    } catch (fallo) {
      notify.error(
        fallo instanceof Error
          ? fallo.message
          : "No se pudo reactivar el pasajero"
      )
    } finally {
      setReactivando(false)
    }
  }

  function confirmarDireccion(
    numero: number,
    campo: string,
    direccion: DireccionGeorreferenciada | null
  ) {
    const siguientes = { ...direcciones, [`${numero}-${campo}`]: direccion }
    setDirecciones(siguientes)
    if (!direccion || !vista) return

    const corregida = {
      ...vista,
      filas: vista.filas.map((fila) =>
        fila.numero === numero
          ? { ...fila, datos: { ...fila.datos, [campo]: direccion.direccion } }
          : fila
      ),
    }
    setVista(corregida)
    setPendienteValidacion(true)
    setDireccionActiva(null)
    void validar(corregida, siguientes)
  }

  const filasConErrores =
    vista?.filas.filter(
      (fila) =>
        Object.keys(fila.errores).length > 0 ||
        Object.keys(fila.errores_nomina ?? {}).length > 0
    ).length ?? 0

  const direccionesPendientes =
    vista?.filas.flatMap((fila) =>
      (["origen", "destino"] as const)
        .map((campo) => ({ campo, clave: `${fila.numero}-${campo}` }))
        .filter(
          ({ campo, clave }) =>
            vista.fuentes_direccion[campo] === "excel" && !direcciones[clave]
        )
    ) ?? []
  const faltaDireccionExcel = direccionesPendientes.length > 0

  function revisarDirecciones() {
    const pendiente = direccionesPendientes[0]
    if (!pendiente || ocupado || !puedeEjecutar || !sesionExterna) return
    setDireccionActiva(pendiente.clave)
  }
  const puedeGuardar = Boolean(
    vista &&
    archivo &&
    puedeEjecutar &&
    !ocupado &&
    !pendienteValidacion &&
    !filasConErrores &&
    !faltaDireccionExcel
  )

  async function guardar() {
    if (!vista || !archivo || !puedeGuardar || guardadoEnCurso.current) return
    guardadoEnCurso.current = true
    setGuardandoCarga(true)
    setOcupado(true)
    setError(null)
    try {
      const carga = await guardarCargaServicios(
        modeloId,
        archivo.name,
        vista,
        direcciones
      )
      setCargaGuardada(String(carga.id))
      setGuardandoCarga(false)
      setOcupado(false)
      router.replace(
        `/dashboard/cargas/gestion-cargas/${modeloId}/servicios?cargaId=${carga.id}`,
        { scroll: false }
      )
    } catch (fallo) {
      setError(
        fallo instanceof Error ? fallo.message : "No se pudo guardar la carga"
      )
      guardadoEnCurso.current = false
      setGuardandoCarga(false)
      setOcupado(false)
    }
  }

  const columnasVisibles = vista?.columnas.filter(
    ({ campo }) => campo !== "origen" && campo !== "destino"
  )

  const pendientesPorFila = new Set(
    direccionesPendientes.map(({ clave }) => Number(clave.split("-")[0]))
  )
  const registros = (vista?.filas ?? []).map((fila) => ({
    fila,
    estado:
      Object.keys(fila.errores).length ||
      Object.keys(fila.errores_nomina ?? {}).length
        ? "errores"
        : pendientesPorFila.has(fila.numero)
          ? "observaciones"
          : "validos",
  }))
  const metricas = [
    {
      id: "total",
      etiqueta: "Total de registros",
      cantidad: registros.length,
      tono: "text-foreground",
      barra: "",
    },
    {
      id: "validos",
      etiqueta: "Registros válidos",
      cantidad: registros.filter((r) => r.estado === "validos").length,
      tono: "text-emerald-700 dark:text-emerald-400",
      barra: "bg-emerald-500",
    },
    {
      id: "observaciones",
      etiqueta: "Direcciones pendientes",
      cantidad: registros.filter((r) => r.estado === "observaciones").length,
      tono: "text-amber-700 dark:text-amber-400",
      barra: "bg-amber-500",
    },
    {
      id: "errores",
      etiqueta: "Con errores",
      cantidad: filasConErrores,
      tono: "text-destructive",
      barra: "bg-destructive",
    },
  ]
  const consulta = busqueda.trim().toLocaleLowerCase("es-CL")
  const registrosVisibles = registros.filter(
    ({ fila, estado }) =>
      (filtro === "total" || estado === filtro) &&
      (!consulta ||
        [
          ...Object.values(fila.datos),
          ...Object.values(fila.pasajero ?? {}),
        ].some((valor) =>
          textoCelda(valor).toLocaleLowerCase("es-CL").includes(consulta)
        ))
  )
  const mostrandoImportacion =
    !cargaId && !ocupado && (!vista || volverImportacion)
  const mostrandoRevision =
    !cargaId && !ocupado && Boolean(vista) && !volverImportacion
  const etapa =
    cargaId || guardandoCarga ? 3 : validando ? 1 : mostrandoImportacion ? 0 : 2

  const gruposColumnas = [
    { titulo: "Grupo", campos: ["grupo"] },
    { titulo: "Pasajero", campos: ["pasajero", "telefono"] },
    { titulo: "RUT", campos: ["rut"] },
    { titulo: "Fecha", campos: ["fecha"] },
    { titulo: "Hora", campos: ["hora"] },
    { titulo: "NG", campos: ["ng"] },
    { titulo: "OS", campos: ["os"] },
  ]
    .map(({ titulo, campos }) => ({
      titulo,
      columnas: campos.flatMap(
        (campo) =>
          columnasVisibles?.filter((columna) => columna.campo === campo) ?? []
      ),
    }))
    .filter(({ columnas }) => columnas.length > 0)
  const otrasColumnas =
    columnasVisibles?.filter(
      (columna) =>
        !gruposColumnas.some((grupo) => grupo.columnas.includes(columna))
    ) ?? []

  const filaDireccion = vista?.filas.find((fila) =>
    (["origen", "destino"] as const).some(
      (campo) => direccionActiva === `${fila.numero}-${campo}`
    )
  )
  const camposDireccion = (["origen", "destino"] as const).filter(
    (campo) => vista?.fuentes_direccion[campo] === "excel"
  )

  if (fichaActiva && puedeEjecutar) {
    const clave = vista?.clave
    const esInactivo = fichaActiva.estado_pasajero === "inactivo"
    const prefijados = {
      rut: clave === "rut" ? fichaActiva.datos.rut : undefined,
      telefono: clave === "telefono" ? fichaActiva.datos.telefono : undefined,
      pasajero: fichaActiva.datos.pasajero,
    }

    return (
      <div className="space-y-4 p-6">
        {esInactivo && (
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border p-3">
            <p className="text-sm">Este pasajero está inactivo en la nómina.</p>
            <Button
              variant="outline"
              onClick={() => setConfirmarReactivacion(true)}
            >
              Reactivar pasajero
            </Button>
          </div>
        )}
        <PasajeroEditor
          key={fichaActiva.numero}
          editar={esInactivo}
          pasajeroSeleccionado={fichaActiva.pasajero_id}
          prefijados={prefijados}
          alCerrar={() => setFichaActiva(null)}
          alGuardar={volverAValidar}
        />
        <AlertDialog
          open={confirmarReactivacion}
          onOpenChange={(open) => {
            if (!reactivando) setConfirmarReactivacion(open)
          }}
        >
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>¿Reactivar pasajero?</AlertDialogTitle>
              <AlertDialogDescription>
                Volverá a estar disponible en la nómina del convenio y se
                revalidará esta carga.
              </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel disabled={reactivando}>
                Cancelar
              </AlertDialogCancel>
              <AlertDialogAction
                disabled={reactivando}
                onClick={reactivarPasajero}
              >
                {reactivando ? "Reactivando…" : "Reactivar"}
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
      </div>
    )
  }

  return (
    <div className="space-y-6 p-6">
      <section className="space-y-5 rounded-xl border bg-card p-4 sm:p-6">
        <Button
          variant="ghost"
          size="sm"
          nativeButton={false}
          render={<Link href="/dashboard/cargas/gestion-cargas" />}
        >
          <ArrowLeft /> Volver a Gestión de cargas
        </Button>
        <header className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="text-2xl font-semibold">Preparar servicios</h1>
            <p className="text-sm text-muted-foreground">
              Importa, valida y prepara los servicios para su creación.
            </p>
          </div>
          <Badge
            variant="outline"
            className={
              sesionExterna ? "text-emerald-700 dark:text-emerald-400" : ""
            }
          >
            {sesionExterna ? "Sesión Autocab conectada" : "Sin sesión Autocab"}
          </Badge>
        </header>
        {(modelo || vista || cargandoModelos) && (
          <div className="flex flex-wrap items-center gap-3 rounded-xl border px-4 py-3">
            <Database
              className="size-5 text-muted-foreground"
              aria-hidden="true"
            />
            <div className="min-w-0 flex-1">
              <p className="font-semibold">
                {modelo?.nombre ?? vista?.modelo ?? "Cargando modelo…"}
              </p>
              <p className="text-sm text-muted-foreground">
                {[
                  modelo?.convenio_nombre,
                  modelo?.convenio_account_code &&
                    `Cuenta ${modelo.convenio_account_code}`,
                  vista && `Formato v${vista.version}`,
                ]
                  .filter(Boolean)
                  .join(" · ")}
              </p>
            </div>
            {modelo && (
              <Badge variant="secondary" className="capitalize">
                {modelo.tipo}
              </Badge>
            )}
            {modelo && !modelo.activo && (
              <Badge variant="outline">Inactivo</Badge>
            )}
          </div>
        )}
        <ol aria-label="Etapas de preparación" className="flex items-start">
          {["Importar", "Validar", "Revisar", "Crear"].map((nombre, indice) => (
            <li
              key={nombre}
              aria-current={etapa === indice ? "step" : undefined}
              className="flex flex-1 items-start last:flex-none"
            >
              <div className="flex min-w-10 flex-col items-center gap-1 text-xs">
                <span
                  className={`grid size-8 place-items-center rounded-full font-semibold ${etapa === indice ? (error ? "bg-destructive text-white" : "bg-primary text-primary-foreground") : indice < etapa ? "bg-emerald-500/15 text-emerald-700 dark:text-emerald-400" : "bg-muted text-muted-foreground"}`}
                >
                  {indice + 1}
                </span>
                {nombre}
              </div>
              {indice < 3 && (
                <span
                  className="mx-2 mt-4 flex-1 border-t"
                  aria-hidden="true"
                />
              )}
            </li>
          ))}
        </ol>
        {puedeEjecutar && mostrandoImportacion && (
          <div className="space-y-4 border-t pt-5">
            <h2 className="font-semibold">Importar archivo de servicios</h2>
            <div
              className={`flex flex-col items-center gap-3 rounded-xl border border-dashed px-4 py-8 text-center ${arrastrando ? "border-primary bg-primary/10" : "bg-muted/20"}`}
              onDragOver={(event) => {
                event.preventDefault()
                if (!ocupado) setArrastrando(true)
              }}
              onDragLeave={() => setArrastrando(false)}
              onDrop={(event) => {
                event.preventDefault()
                setArrastrando(false)
                seleccionarArchivo(event.dataTransfer.files[0] ?? null)
              }}
            >
              <FileXls
                className="size-8 text-muted-foreground"
                aria-hidden="true"
              />
              <p className="max-w-full font-medium break-all">
                {archivo?.name ?? "Arrastra tu archivo Excel aquí"}
              </p>
              <p className="text-sm text-muted-foreground">
                {archivo
                  ? `${new Intl.NumberFormat("es-CL", { maximumFractionDigits: 1 }).format(archivo.size / 1024)} KB`
                  : "Formato admitido: .xlsx"}
              </p>
              <Input
                ref={selectorArchivo}
                type="file"
                accept=".xlsx"
                hidden
                disabled={ocupado}
                onChange={(event) => {
                  seleccionarArchivo(event.target.files?.[0] ?? null)
                  event.target.value = ""
                }}
              />
              <div className="flex flex-wrap justify-center gap-2">
                <Button
                  disabled={ocupado}
                  variant={archivo ? "outline" : "default"}
                  onClick={() => selectorArchivo.current?.click()}
                >
                  {archivo ? "Reemplazar archivo" : "Seleccionar archivo"}
                </Button>
                {archivo && (
                  <Button
                    variant="ghost"
                    disabled={ocupado}
                    onClick={() => seleccionarArchivo(null)}
                  >
                    Quitar
                  </Button>
                )}
              </div>
            </div>
            {modelo?.tiene_formato_publicado && (
              <Button
                variant="ghost"
                size="sm"
                disabled={descargando || ocupado}
                onClick={() => void descargar()}
              >
                {descargando ? <Spinner /> : <DownloadSimple />} Descargar
                formato de carga
              </Button>
            )}
            <div className="flex items-center justify-between gap-3 border-t pt-4">
              <span className="text-sm text-muted-foreground">
                Paso {etapa + 1} de 4
              </span>
              <Button
                onClick={() => void validar()}
                disabled={!archivo || ocupado}
              >
                Continuar
              </Button>
            </div>
          </div>
        )}
        {!puedeEjecutar && !cargaId && (
          <p className="text-sm text-muted-foreground">
            Modo solo lectura. Se requiere el permiso EJECUTAR para importar.
          </p>
        )}
      </section>
      {!cargaId && ocupado && (
        <div
          role="status"
          className="flex items-start gap-3 rounded-xl border bg-card p-4 sm:p-6"
        >
          <Spinner className="mt-0.5 text-primary" aria-hidden="true" />
          <div>
            <p className="font-semibold">
              {guardandoCarga
                ? "Preparando servicios"
                : "Validando archivo Excel"}
            </p>
            <p className="text-sm text-muted-foreground">
              {guardandoCarga
                ? "Guardando la carga para abrir el resumen."
                : "Comprobando los registros y las direcciones disponibles."}
            </p>
          </div>
        </div>
      )}
      {!cargaId && error && (
        <p
          role="alert"
          className="flex items-start gap-2 rounded-lg border border-destructive/30 bg-destructive/5 p-4 text-sm text-destructive"
        >
          <WarningCircle
            className="mt-0.5 size-4 shrink-0"
            aria-hidden="true"
          />
          {error}
        </p>
      )}
      {vista && mostrandoRevision && (
        <section
          className="space-y-3"
          aria-busy={ocupado}
          aria-labelledby="revision-servicios"
        >
          <div className="flex flex-col gap-4 rounded-xl border bg-card p-4 sm:flex-row sm:items-start sm:justify-between sm:p-6">
            <div className="space-y-1">
              <h2 id="revision-servicios" className="text-lg font-semibold">
                Resultado de validación
              </h2>
              <p className="text-sm text-muted-foreground">
                {archivo?.name ?? vista.modelo} · Formato v{vista.version}
              </p>
              <p role="status" className="text-sm text-muted-foreground">
                {vista.filas.length} filas · {filasConErrores} con errores
                {pendienteValidacion && " · Hay cambios por validar"}
              </p>
              {faltaDireccionExcel && (
                <p className="text-sm text-amber-700 dark:text-amber-400">
                  Confirma las direcciones del Excel antes de guardar.
                </p>
              )}
            </div>
            {puedeEjecutar && (
              <div className="flex flex-wrap items-center gap-2">
                <Button
                  variant="outline"
                  onClick={() => setVolverImportacion(true)}
                >
                  <ArrowLeft aria-hidden="true" /> Volver a importar
                </Button>
                <Button variant="outline" onClick={() => void validar()}>
                  Volver a validar
                </Button>
                <Button onClick={guardar} disabled={!puedeGuardar}>
                  <FloppyDisk aria-hidden="true" />
                  Guardar y previsualizar
                </Button>
              </div>
            )}
          </div>
          <div className="space-y-3 rounded-xl border bg-card p-4">
            <div className="grid grid-cols-2 gap-2 lg:grid-cols-4">
              {metricas.map(({ id, etiqueta, cantidad, tono }) => (
                <Button
                  key={id}
                  variant="outline"
                  aria-pressed={filtro === id}
                  className="h-auto flex-col items-start gap-1 p-3 text-left whitespace-normal aria-pressed:border-primary"
                  onClick={() => setFiltro(id)}
                >
                  <span className="px-7 text-xs text-muted-foreground">
                    {etiqueta}
                  </span>
                  <span
                    className={`px-7 text-xl font-semibold tabular-nums ${tono}`}
                  >
                    {cantidad}
                  </span>
                </Button>
              ))}
            </div>
            {registros.length > 0 && (
              <div
                className="flex h-2 overflow-hidden rounded-full bg-muted"
                aria-hidden="true"
              >
                {metricas.slice(1).map(({ id, cantidad, barra }) => (
                  <span
                    key={id}
                    className={barra}
                    style={{ width: `${(cantidad / registros.length) * 100}%` }}
                  />
                ))}
              </div>
            )}
            {(filasConErrores > 0 || faltaDireccionExcel) && (
              <p className="flex items-center gap-2 text-sm text-muted-foreground">
                <WarningCircle
                  className="size-4 shrink-0 text-amber-600"
                  aria-hidden="true"
                />
                Se encontraron registros que requieren revisión.
              </p>
            )}
          </div>
          <div className="flex items-start justify-between gap-3 pt-3">
            <div>
              <h2 className="text-lg font-semibold">Revisión de pasajeros</h2>
              <p className="text-sm text-muted-foreground">
                Compara Nómina y Excel. Si los datos de identidad difieren,
                revisa cuál debes corregir.
              </p>
            </div>
            <Badge variant="secondary">{registros.length} registros</Badge>
          </div>
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-t-lg border bg-card px-4 py-3">
            {vista.clave && (
              <div
                className="flex gap-2 text-xs"
                aria-label="Origen de los datos"
              >
                <span className="rounded-md bg-emerald-500/10 px-2 py-1">
                  Nómina
                </span>
                <span className="rounded-md bg-sky-500/10 px-2 py-1">
                  Excel
                </span>
              </div>
            )}
            <Input
              className="w-full sm:w-56"
              value={busqueda}
              onChange={(event) => setBusqueda(event.target.value)}
              aria-label="Buscar en los registros"
              placeholder="Buscar pasajero, RUT o grupo…"
            />
            <span role="status" className="text-xs text-muted-foreground">
              {registrosVisibles.length} de {registros.length} filas
            </span>
            {faltaDireccionExcel && puedeEjecutar && (
              <Button
                variant="outline"
                size="sm"
                disabled={ocupado || !sesionExterna}
                title={
                  !sesionExterna
                    ? "Requiere sesión activa en Autocab"
                    : undefined
                }
                onClick={revisarDirecciones}
                aria-label={`Revisar direcciones. ${direccionesPendientes.length} pendientes`}
              >
                <MapPin aria-hidden="true" />
                Revisar direcciones ({direccionesPendientes.length})
              </Button>
            )}
          </div>
          <div className="-mt-3 rounded-b-lg border border-t-0 bg-card">
            <Table
              className="w-max min-w-full table-auto"
              aria-label="Vista previa del Excel de servicios"
            >
              <TableHeader className="bg-muted/50">
                <TableRow>
                  {gruposColumnas.map(({ titulo }) => (
                    <TableHead key={titulo}>{titulo}</TableHead>
                  ))}
                  {otrasColumnas.map((columna) => (
                    <TableHead key={columna.campo}>{columna.titulo}</TableHead>
                  ))}
                  <TableHead>Origen / Destino</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {registrosVisibles.length === 0 && (
                  <TableRow>
                    <TableCell
                      colSpan={gruposColumnas.length + otrasColumnas.length + 1}
                      className="py-8 text-center text-muted-foreground"
                    >
                      No hay registros para mostrar.
                    </TableCell>
                  </TableRow>
                )}
                {registrosVisibles.map(({ fila }) => {
                  const direccion = (campo: "origen" | "destino") =>
                    vista.fuentes_direccion[campo] === "excel"
                      ? textoCelda(
                          direcciones[`${fila.numero}-${campo}`] ??
                            fila.datos[campo]
                        )
                      : textoCelda(
                          vista.direcciones_fijas?.[campo] ??
                            fila.pasajero?.[campo]
                        )
                  const origen =
                    vista.sentido === "invertido" ? "destino" : "origen"
                  const destino = origen === "origen" ? "destino" : "origen"

                  function celdaExcel(
                    columna: VistaServicios["columnas"][number]
                  ) {
                    const campo = columna.campo
                    const esHora =
                      campo === "hora" ||
                      columna.tipo_libre === "hora" ||
                      columna.validacion === "hora"
                    const clave = `${fila.numero}-${campo}`
                    const esDireccion =
                      campo === "origen" || campo === "destino"
                    const sinConfirmar =
                      esDireccion &&
                      vista?.fuentes_direccion[campo] === "excel" &&
                      !direcciones[clave]
                    const mensaje =
                      fila.errores[campo] ??
                      (sinConfirmar
                        ? "Dirección pendiente de confirmar"
                        : undefined)
                    const valorNomina = fila.pasajero?.[campo]
                    const textoNomina = textoCelda(valorNomina, esHora)
                    const textoExcel = esDireccion
                      ? direccion(campo)
                      : textoCelda(fila.datos[campo], esHora)
                    const esIdentidad = ["grupo", "rut", "pasajero"].includes(
                      campo
                    )
                    const difiere =
                      textoNomina.trim().toLocaleLowerCase("es-CL") !==
                      textoExcel.trim().toLocaleLowerCase("es-CL")
                    const mostrarNomina =
                      !esDireccion &&
                      Boolean(vista?.clave) &&
                      valorNomina != null &&
                      (esIdentidad || difiere)
                    const mostrarEtiqueta = esDireccion || campo === "telefono"

                    return (
                      <div
                        key={campo}
                        id={
                          esDireccion
                            ? `direccion-servicio-${clave}`
                            : undefined
                        }
                        tabIndex={esDireccion ? -1 : undefined}
                        className={`rounded-md ${esDireccion ? "max-w-80" : "max-w-64"} ${direccionActiva === clave ? "min-w-64 bg-primary/10" : ""}`}
                      >
                        {mostrarEtiqueta && (
                          <span className="block text-xs text-muted-foreground">
                            {esDireccion
                              ? campo === origen
                                ? "Origen"
                                : "Destino"
                              : columna.titulo}
                          </span>
                        )}
                        {mostrarNomina && (
                          <p className="mt-1 rounded-md bg-emerald-500/10 px-2 py-1 text-xs whitespace-normal">
                            <span className="sr-only">Nómina: </span>
                            {textoNomina}
                          </p>
                        )}
                        <div className="space-y-1">
                          <span
                            className={`whitespace-normal ${mostrarNomina ? "block rounded-md bg-sky-500/10 px-2 py-1" : ""} ${["grupo", "pasajero", "hora"].includes(campo) ? "font-medium" : ""}`}
                          >
                            {mostrarNomina && (
                              <span className="text-muted-foreground">
                                Excel:{" "}
                              </span>
                            )}
                            {textoExcel}
                            {esDireccion && direcciones[clave] && !mensaje && (
                              <span className="ml-2 text-xs text-emerald-700 dark:text-emerald-400">
                                Confirmada
                              </span>
                            )}
                          </span>
                          {esIdentidad && mostrarNomina && difiere && (
                            <p className="text-xs font-medium text-amber-700 dark:text-amber-400">
                              Datos distintos. Revisa la nómina o el Excel.
                            </p>
                          )}
                          {esDireccion &&
                            puedeEjecutar &&
                            (sinConfirmar || direcciones[clave]) && (
                              <Button
                                type="button"
                                size={sinConfirmar ? "sm" : "icon-sm"}
                                variant={sinConfirmar ? "outline" : "ghost"}
                                className={
                                  sinConfirmar ? "flex" : "ml-1 align-middle"
                                }
                                disabled={ocupado || !sesionExterna}
                                aria-label={
                                  sinConfirmar
                                    ? undefined
                                    : "Editar dirección confirmada"
                                }
                                title={
                                  !sesionExterna
                                    ? "Requiere sesión activa en Autocab"
                                    : sinConfirmar
                                      ? undefined
                                      : "Editar dirección"
                                }
                                onClick={() => setDireccionActiva(clave)}
                              >
                                {sinConfirmar ? (
                                  "Confirmar dirección"
                                ) : (
                                  <PencilSimple aria-hidden="true" />
                                )}
                              </Button>
                            )}
                          {campo === vista?.clave &&
                            fila.estado_pasajero &&
                            puedeEjecutar &&
                            !pendienteValidacion && (
                              <Button
                                type="button"
                                size="sm"
                                variant="outline"
                                disabled={ocupado}
                                onClick={() => setFichaActiva(fila)}
                              >
                                {fila.estado_pasajero === "nuevo"
                                  ? "Registrar pasajero"
                                  : "Revisar ficha"}
                              </Button>
                            )}
                          {mensaje && (
                            <p
                              className={`mt-1 text-xs whitespace-normal ${sinConfirmar && !fila.errores[campo] ? "text-amber-700 dark:text-amber-400" : "text-destructive"}`}
                            >
                              {mensaje}
                            </p>
                          )}
                        </div>
                      </div>
                    )
                  }

                  return (
                    <TableRow
                      key={fila.numero}
                      className={
                        pendientesPorFila.has(fila.numero)
                          ? "bg-amber-400/15 hover:bg-amber-400/20"
                          : "odd:bg-muted/20"
                      }
                    >
                      {gruposColumnas.map(({ titulo, columnas }) => (
                        <TableCell key={titulo} className="space-y-1 align-top">
                          {columnas.map(celdaExcel)}
                        </TableCell>
                      ))}
                      {otrasColumnas.map((columna) => (
                        <TableCell key={columna.campo} className="align-top">
                          {celdaExcel(columna)}
                        </TableCell>
                      ))}
                      <TableCell className="min-w-52 space-y-2 align-top whitespace-normal">
                        {([origen, destino] as const).map((campo) => {
                          const columna = vista.columnas.find(
                            (item) => item.campo === campo
                          )
                          if (
                            columna &&
                            vista.fuentes_direccion[campo] === "excel"
                          ) {
                            return celdaExcel(columna)
                          }

                          return (
                            <div
                              key={campo}
                              className="max-w-80 align-top whitespace-normal"
                            >
                              <span className="block text-[11px] text-muted-foreground">
                                {campo === origen ? "Origen" : "Destino"}
                              </span>
                              <span>{direccion(campo)}</span>
                              {fila.errores_nomina?.[campo] && (
                                <p className="mt-1 text-xs text-destructive">
                                  {fila.errores_nomina[campo]}
                                </p>
                              )}
                            </div>
                          )
                        })}
                      </TableCell>
                    </TableRow>
                  )
                })}
              </TableBody>
            </Table>
          </div>
        </section>
      )}
      {cargaId && (
        <ResumenServicios
          key={cargaId}
          modeloId={String(modeloId)}
          cargaId={cargaId}
          integrado
        />
      )}
      <Dialog
        open={Boolean(filaDireccion)}
        onOpenChange={(open) => {
          if (!open) setDireccionActiva(null)
        }}
      >
        <DialogContent className="sm:max-w-xl">
          <DialogHeader>
            <DialogTitle>Revisar direcciones</DialogTitle>
            <DialogDescription>
              {filaDireccion?.pasajero?.pasajero != null
                ? textoCelda(filaDireccion.pasajero.pasajero)
                : filaDireccion?.datos.pasajero ||
                  "Selecciona la dirección correcta en Autocab."}
            </DialogDescription>
          </DialogHeader>
          {filaDireccion &&
            camposDireccion.map((campo) => {
              const clave = `${filaDireccion.numero}-${campo}`
              const esOrigen =
                vista?.sentido === "invertido"
                  ? campo === "destino"
                  : campo === "origen"
              const etiqueta = esOrigen
                ? "Origen del viaje"
                : "Destino del viaje"
              return (
                <div
                  key={clave}
                  className="min-w-0 space-y-2 rounded-lg border p-3"
                >
                  <p className="text-xs text-muted-foreground">
                    {etiqueta} en el Excel
                  </p>
                  <p className="text-sm wrap-break-word">
                    {filaDireccion.datos[campo] || "—"}
                  </p>
                  {filaDireccion.errores[campo] && (
                    <p role="alert" className="text-xs text-destructive">
                      {filaDireccion.errores[campo]}
                    </p>
                  )}
                  <AddressAutocomplete
                    label={etiqueta}
                    initialText={filaDireccion.datos[campo]}
                    value={direcciones[clave] ?? null}
                    disabled={ocupado || !sesionExterna || !puedeEjecutar}
                    onChange={(direccion) =>
                      confirmarDireccion(filaDireccion.numero, campo, direccion)
                    }
                  />
                </div>
              )
            })}
        </DialogContent>
      </Dialog>
    </div>
  )
}
