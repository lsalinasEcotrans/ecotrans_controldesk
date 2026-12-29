"use client"

import Link from "next/link"
import { useParams, useRouter } from "next/navigation"
import { useRef, useState } from "react"
import { ArrowLeft, FileXls, MapPin, PencilSimple } from "@phosphor-icons/react"
import { AddressAutocomplete } from "@/components/ghost/address-autocomplete"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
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
import { notify } from "@/lib/toast"
import { useUser } from "@/components/user-provider"
import { confirmarDireccionesAutomaticamente } from "@/services/ghost/ghost-api"
import type { DireccionGeorreferenciada } from "@/services/ghost/types"
import { useGestionVales } from "../../hooks/use-gestion-vales"
import {
  analizarVales,
  guardarVales,
  type ValePreparado,
} from "../../services/gestion-vales-api"

const ruta = "/dashboard/cargas/gestion-vales"
const cargos = {
  bandera: "Bajada de bandera",
  kilometros: "Kilómetros",
  minutos: "Minutos",
  tag: "TAG",
  peajes: "Peajes",
  estacionamiento: "Estacionamiento",
}
function importe(valor: string) {
  return "$" + valor.replace(/(\.\d*?[1-9])0+$|\.0+$/, "$1").replace(".", ",")
}

export default function CargarValesPage() {
  const router = useRouter()
  const { clienteId } = useParams<{ clienteId: string }>()
  const { user, hasPermiso } = useUser()
  const puedeEjecutar = hasPermiso("cargas.gestion-vales", "EJECUTAR")
  const sesionExterna = user?.api_externa === true
  const { data: clientes, isLoading, error: errorClientes } = useGestionVales()
  const cliente = clientes?.find(({ id }) => String(id) === clienteId)
  const [archivo, setArchivo] = useState<File | null>(null)
  const [volverImportacion, setVolverImportacion] = useState(false)
  const selectorArchivo = useRef<HTMLInputElement>(null)
  const [arrastrando, setArrastrando] = useState(false)
  const [filas, setFilas] = useState<ValePreparado[]>([])
  const [direcciones, setDirecciones] = useState<
    Record<string, DireccionGeorreferenciada | null>
  >({})
  const [editandoPunto, setEditandoPunto] = useState<string | null>(null)
  const [revisando, setRevisando] = useState<ValePreparado | null>(null)
  const [ocupado, setOcupado] = useState(false)
  const [error, setError] = useState("")
  const enCurso = useRef(false)

  const [guardando, setGuardando] = useState(false)
  const [cargaId, setCargaId] = useState<number | null>(null)
  const solicitud = useRef<string | null>(null)
  const pendientes = filas.filter(
    (vale) =>
      vale.total === null ||
      Object.keys(vale.errores).length > 0 ||
      vale.puntos.some((_, indice) => !direcciones[`${vale.fila}-${indice}`])
  ).length
  const puedeGuardar =
    puedeEjecutar &&
    sesionExterna &&
    cliente?.activo &&
    !pendientes &&
    !guardando &&
    !cargaId

  async function guardar() {
    if (!puedeGuardar || !archivo || enCurso.current) return
    enCurso.current = true
    setGuardando(true)
    try {
      solicitud.current ??= crypto.randomUUID()
      const resultado = await guardarVales(
        clienteId,
        archivo.name,
        solicitud.current,
        filas,
        direcciones
      )
      setCargaId(resultado.id)
      router.push(`${ruta}/${clienteId}/cargas/${resultado.id}`)
      notify.success("Carga de vales guardada")
    } catch (fallo) {
      notify.error(
        fallo instanceof Error ? fallo.message : "No se pudo guardar la carga"
      )
    } finally {
      enCurso.current = false
      setGuardando(false)
    }
  }

  const etapa = ocupado ? 1 : filas.length > 0 && !volverImportacion ? 2 : 0

  function seleccionarArchivo(nuevo: File | null) {
    if (ocupado || !puedeEjecutar || !cliente?.activo) return
    if (nuevo && !/\.xlsx$/i.test(nuevo.name)) {
      setError("Selecciona un archivo Excel en formato .xlsx.")
      return
    }
    solicitud.current = null
    setCargaId(null)
    setArchivo(nuevo)
    setFilas([])
    setDirecciones({})
    setRevisando(null)
    setEditandoPunto(null)
    setError("")
  }

  async function analizar() {
    if (!archivo || !cliente?.activo || !puedeEjecutar || enCurso.current)
      return
    if (filas.length > 0) {
      setVolverImportacion(false)
      setError("")
      return
    }
    enCurso.current = true
    setVolverImportacion(false)
    setOcupado(true)
    setError("")
    setFilas([])
    setDirecciones({})
    try {
      const resultado = await analizarVales(clienteId, archivo)
      if (sesionExterna) {
        const puntos = resultado.filas.flatMap((vale) =>
          vale.puntos.map(({ texto }, indice) => ({
            clave: `${vale.fila}-${indice}`,
            texto,
          }))
        )
        setDirecciones(await confirmarDireccionesAutomaticamente(puntos, true))
      }
      setFilas(resultado.filas)
    } catch (fallo) {
      setError(
        fallo instanceof Error
          ? fallo.message
          : "No se pudo analizar la planilla"
      )
    } finally {
      enCurso.current = false
      setOcupado(false)
    }
  }

  return (
    <div className="space-y-5 p-4 sm:p-6">
      <section className="space-y-5 rounded-xl border bg-card p-4 sm:p-6">
        <Button
          variant="ghost"
          nativeButton={false}
          render={<Link href={ruta} />}
        >
          <ArrowLeft /> Volver a Gestión de vales
        </Button>
        <header className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="text-2xl font-semibold">Cargar vales</h1>
            {cliente && (
              <p className="text-sm text-muted-foreground">
                {cliente.convenio_nombre} · Cuenta{" "}
                {cliente.convenio_account_code}
              </p>
            )}
            {isLoading && (
              <p role="status" className="text-sm text-muted-foreground">
                Cargando cliente…
              </p>
            )}
            {errorClientes && (
              <p role="alert" className="text-sm text-destructive">
                {errorClientes.message}
              </p>
            )}
            {!isLoading && !errorClientes && !cliente && (
              <p role="alert" className="text-sm text-destructive">
                Cliente no encontrado.
              </p>
            )}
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
        {cliente && (
          <>
            <ol
              aria-label="Etapas de carga de vales"
              className="flex items-start"
            >
              {["Importar", "Validar", "Revisar"].map((nombre, indice) => (
                <li
                  key={nombre}
                  aria-current={etapa === indice ? "step" : undefined}
                  className="flex flex-1 items-start last:flex-none"
                >
                  <div className="flex min-w-10 flex-col items-center gap-1 text-xs">
                    <span
                      className={`grid size-8 place-items-center rounded-full font-semibold ${etapa === indice ? "bg-primary text-primary-foreground" : indice < etapa ? "bg-emerald-500/15 text-emerald-700 dark:text-emerald-400" : "bg-muted text-muted-foreground"}`}
                    >
                      {indice + 1}
                    </span>
                    {nombre}
                  </div>
                  {indice < 2 && (
                    <span
                      className="mx-2 mt-4 flex-1 border-t"
                      aria-hidden="true"
                    />
                  )}
                </li>
              ))}
            </ol>
            {etapa === 0 && (
              <div className="space-y-4 border-t pt-5">
                <h2 className="font-semibold">Importar planilla de vales</h2>
                <div
                  className={`flex flex-col items-center gap-3 rounded-xl border border-dashed px-4 py-8 text-center ${arrastrando ? "border-primary bg-primary/10" : "bg-muted/20"}`}
                  onDragOver={(event) => {
                    event.preventDefault()
                    if (puedeEjecutar && cliente.activo && !ocupado)
                      setArrastrando(true)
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
                    id="excel-vales"
                    ref={selectorArchivo}
                    type="file"
                    accept=".xlsx"
                    hidden
                    aria-label="Planilla de vales (.xlsx)"
                    disabled={!puedeEjecutar || !cliente.activo}
                    onChange={(event) => {
                      seleccionarArchivo(event.target.files?.[0] ?? null)
                      event.target.value = ""
                    }}
                  />
                  <div className="flex flex-wrap justify-center gap-2">
                    <Button
                      variant={archivo ? "outline" : "default"}
                      disabled={!puedeEjecutar || !cliente.activo}
                      onClick={() => selectorArchivo.current?.click()}
                    >
                      {archivo ? "Reemplazar archivo" : "Seleccionar archivo"}
                    </Button>
                    {archivo && (
                      <Button
                        variant="ghost"
                        disabled={!puedeEjecutar || !cliente.activo}
                        onClick={() => seleccionarArchivo(null)}
                      >
                        Quitar
                      </Button>
                    )}
                  </div>
                </div>
                {!cliente.activo && (
                  <p className="text-sm text-muted-foreground">
                    El cliente está inactivo.
                  </p>
                )}
                {!puedeEjecutar && (
                  <p className="text-sm text-muted-foreground">
                    La carga requiere el permiso EJECUTAR.
                  </p>
                )}
                <div className="flex items-center justify-between gap-3 border-t pt-4">
                  <span className="text-sm text-muted-foreground">
                    Paso 1 de 3
                  </span>
                  <Button
                    disabled={
                      !archivo || ocupado || !puedeEjecutar || !cliente.activo
                    }
                    onClick={() => void analizar()}
                  >
                    Continuar
                  </Button>
                </div>
              </div>
            )}
          </>
        )}
      </section>
      {ocupado && (
        <div
          role="status"
          className="flex items-start gap-3 rounded-xl border bg-card p-4 sm:p-6"
        >
          <Spinner className="mt-0.5 text-primary" aria-hidden="true" />
          <div>
            <p className="font-semibold">Validando archivo Excel</p>
            <p className="text-sm text-muted-foreground">
              Comprobando las tarifas y preparando los recorridos de los vales.
            </p>
          </div>
        </div>
      )}
      {error && (
        <p
          role="alert"
          className="rounded-lg border border-destructive/30 bg-destructive/5 p-4 text-sm text-destructive"
        >
          {error}
        </p>
      )}
      {etapa === 2 && (
        <section className="rounded-xl border bg-card">
          <header className="flex flex-wrap items-center justify-between gap-2 border-b p-4">
            <div>
              <h2 className="font-semibold">Revisión de vales</h2>
              <p className="text-sm text-muted-foreground">{archivo?.name}</p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <Badge variant="secondary">{filas.length} vales</Badge>
              {puedeEjecutar && !cargaId && (
                <Button size="sm" disabled={!puedeGuardar} onClick={guardar}>
                  {guardando && <Spinner />}
                  {guardando ? "Guardando…" : "Guardar carga"}
                </Button>
              )}
              {puedeEjecutar && (
                <Button
                  variant="outline"
                  size="sm"
                  disabled={guardando}
                  onClick={() => setVolverImportacion(true)}
                >
                  <ArrowLeft aria-hidden="true" /> Volver a importar
                </Button>
              )}
            </div>
            {cargaId ? (
              <p role="status" className="w-full text-sm text-emerald-600">
                Carga #{cargaId} guardada. Pendiente de envío a Autocab.
              </p>
            ) : (
              pendientes > 0 && (
                <p className="w-full text-sm text-muted-foreground">
                  Revisa los datos, tarifas y direcciones de {pendientes}{" "}
                  {pendientes === 1 ? "vale" : "vales"} antes de guardar.
                </p>
              )
            )}
            {!sesionExterna && (
              <p className="w-full text-sm text-muted-foreground">
                Inicia sesión en Autocab para confirmar direcciones.
              </p>
            )}
          </header>
          <Table>
            <TableHeader className="bg-muted/40">
              <TableRow>
                {[
                  "Tipo vale",
                  "Vale físico",
                  "Móvil",
                  "Tipo tarifa",
                  "Fecha",
                  "Recorrido",
                  "KM",
                  "Min.",
                  "TAG",
                  "Peaje",
                  "Est.",
                  "Total del vale",
                ].map((titulo) => (
                  <TableHead key={titulo}>{titulo}</TableHead>
                ))}
              </TableRow>
            </TableHeader>
            <TableBody>
              {filas.map((vale) => {
                const pendientes = vale.puntos.filter(
                  (_, indice) => !direcciones[`${vale.fila}-${indice}`]
                ).length
                return (
                  <TableRow
                    key={vale.fila}
                    className={pendientes ? "bg-amber-500/5" : undefined}
                  >
                    <TableCell className="align-top">
                      {vale.datos.TipoVale || "—"}
                    </TableCell>
                    <TableCell className="align-top">
                      {vale.datos.ValeFisico || "—"}
                    </TableCell>
                    <TableCell className="align-top">
                      {vale.datos.NMovil || "—"}
                    </TableCell>
                    <TableCell className="max-w-72 align-top whitespace-normal">
                      <p className="font-medium">
                        {vale.tarifa ?? (vale.datos.TipoMovil || "—")}
                      </p>
                      {Object.entries(vale.errores)
                        .filter(
                          ([campo]) =>
                            !(
                              (campo === "Origen" &&
                                direcciones[`${vale.fila}-0`]) ||
                              (campo === "Destino" &&
                                direcciones[
                                  `${vale.fila}-${vale.puntos.length - 1}`
                                ])
                            )
                        )
                        .map(([campo, mensaje]) => (
                          <p key={campo} className="text-xs text-destructive">
                            {campo}: {mensaje}
                          </p>
                        ))}
                    </TableCell>
                    <TableCell className="align-top">
                      {vale.datos.Fecha?.replace(
                        /^(\d{4}-\d{2}-\d{2})[ T].*$/,
                        "$1"
                      ) || "—"}
                    </TableCell>
                    <TableCell className="max-w-80 align-top whitespace-normal">
                      <p className="text-xs text-muted-foreground">
                        {vale.puntos[0]?.texto || "Sin origen"} →{" "}
                        {vale.puntos.at(-1)?.texto || "Sin destino"}
                      </p>
                      <Button
                        variant="outline"
                        size="sm"
                        className="mt-2"
                        onClick={() => setRevisando(vale)}
                      >
                        <MapPin /> Revisar recorrido
                      </Button>
                      <p className="mt-1 text-xs text-muted-foreground">
                        {pendientes
                          ? `${pendientes} por confirmar`
                          : "Confirmado"}
                      </p>
                    </TableCell>
                    {[
                      "kilometros",
                      "minutos",
                      "tag",
                      "peajes",
                      "estacionamiento",
                    ].map((cargo) => {
                      const subtotal = vale.desglose?.[cargo]
                      const factor = vale.factores?.[cargo]
                      return (
                        <TableCell
                          key={cargo}
                          className="text-center align-top tabular-nums"
                        >
                          <p className="font-medium">
                            {subtotal == null ? "—" : importe(subtotal)}
                          </p>
                          {factor && (
                            <p className="mt-1 text-xs whitespace-nowrap text-muted-foreground">
                              {importe(factor.cantidad).slice(1)} ×{" "}
                              {importe(factor.unitario)}
                            </p>
                          )}
                        </TableCell>
                      )
                    })}
                    <TableCell className="align-top font-semibold tabular-nums">
                      {vale.total == null ? "—" : importe(vale.total)}
                      {vale.desglose && (
                        <details className="mt-1 text-xs font-normal text-muted-foreground">
                          <summary className="cursor-pointer">
                            Ver desglose
                          </summary>
                          <dl className="mt-2 grid gap-1">
                            {Object.entries(vale.desglose).map(
                              ([cargo, valor]) => (
                                <div
                                  key={cargo}
                                  className="flex justify-between gap-2"
                                >
                                  <dt>
                                    {cargos[cargo as keyof typeof cargos]}
                                  </dt>
                                  <dd>{importe(valor)}</dd>
                                </div>
                              )
                            )}
                          </dl>
                        </details>
                      )}
                    </TableCell>
                  </TableRow>
                )
              })}
            </TableBody>
          </Table>
        </section>
      )}
      <Dialog
        open={revisando !== null}
        onOpenChange={(open) => {
          if (!open) {
            setRevisando(null)
            setEditandoPunto(null)
          }
        }}
      >
        <DialogContent className="max-h-[90dvh] overflow-y-auto sm:max-w-2xl">
          <DialogHeader>
            <DialogTitle>Recorrido del vale</DialogTitle>
            <DialogDescription>
              Fila {revisando?.fila} ·{" "}
              {revisando?.datos.Pasajero || "Sin pasajero"}
            </DialogDescription>
          </DialogHeader>
          {revisando?.puntos.map((punto, indice) => {
            const clave = `${revisando.fila}-${indice}`
            const confirmada = direcciones[clave]
            const editable = !confirmada || editandoPunto === clave
            return (
              <div key={clave} className="space-y-2 rounded-lg border p-3">
                <p className="text-sm font-medium">
                  {punto.etiqueta} en el Excel
                </p>
                <p className="text-xs text-muted-foreground">
                  {punto.texto || "Sin dirección"}
                </p>
                {editable ? (
                  <AddressAutocomplete
                    incluirZona
                    label={punto.etiqueta}
                    initialText={punto.texto}
                    value={confirmada ?? null}
                    disabled={
                      !puedeEjecutar || !sesionExterna || guardando || !!cargaId
                    }
                    onChange={(direccion) => {
                      setDirecciones((actual) => ({
                        ...actual,
                        [clave]: direccion,
                      }))
                      if (direccion) setEditandoPunto(null)
                    }}
                  />
                ) : (
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <p className="text-sm wrap-break-word">
                        {confirmada.direccion}
                      </p>
                      <p className="text-xs text-emerald-700 dark:text-emerald-400">
                        GPS confirmado · {confirmada.latitud},{" "}
                        {confirmada.longitud}
                      </p>
                    </div>
                    <Button
                      variant="ghost"
                      size="icon-sm"
                      disabled={
                        !puedeEjecutar ||
                        !sesionExterna ||
                        guardando ||
                        !!cargaId
                      }
                      aria-label={`Editar ${punto.etiqueta.toLowerCase()}`}
                      onClick={() => setEditandoPunto(clave)}
                    >
                      <PencilSimple aria-hidden="true" />
                    </Button>
                  </div>
                )}
              </div>
            )
          })}
        </DialogContent>
      </Dialog>
    </div>
  )
}
