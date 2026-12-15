"use client"

import { useRef, useState } from "react"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { ArrowLeft } from "@phosphor-icons/react"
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
import { PasajeroEditor } from "../[modeloId]/pasajeros/components/pasajero-editor"
import { consultarPasajeros, rutaApiPasajeros } from "../services/pasajeros-api"
import { useActualizarPasajeros } from "../hooks/use-pasajeros"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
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
import {
  coordenadasValidas,
  fetchGhostAutocomplete,
  resolverDireccion,
} from "@/services/ghost/ghost-api"
import type { DireccionGeorreferenciada } from "@/services/ghost/types"

function textoCelda(valor: unknown) {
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
  const confirmadas = { ...previas }
  const consultas = new Map<string, DireccionGeorreferenciada | null>()
  const normalizar = (texto: string) =>
    texto.trim().replace(/\s+/g, " ").toLocaleLowerCase("es-CL")

  for (const fila of vista.filas) {
    for (const campo of ["origen", "destino"] as const) {
      const texto = fila.datos[campo]?.trim()
      const celda = `${fila.numero}-${campo}`
      if (
        !texto ||
        texto.length < 3 ||
        confirmadas[celda] ||
        vista.fuentes_direccion[campo] !== "excel"
      )
        continue

      const clave = normalizar(texto)
      if (!consultas.has(clave)) {
        let confirmada = null
        try {
          const { searchResults } = await fetchGhostAutocomplete(texto)
          const exactas = searchResults.filter(
            (direccion) =>
              direccion.customAddressID != null &&
              normalizar(direccion.address) === clave
          )
          if (
            exactas.length === 1 &&
            coordenadasValidas(exactas[0].fullAddress?.coordinate)
          ) {
            confirmada = await resolverDireccion(exactas[0])
          }
        } catch {
          // La celda queda disponible para revisión manual.
        }
        consultas.set(clave, confirmada)
      }

      const confirmada = consultas.get(clave)
      if (confirmada) confirmadas[celda] = confirmada
    }
  }
  return confirmadas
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
  const guardadoEnCurso = useRef(false)
  const [guardandoCarga, setGuardandoCarga] = useState(false)
  const [archivo, setArchivo] = useState<File | null>(null)
  const [vista, setVista] = useState<VistaServicios | null>(null)
  const [ocupado, setOcupado] = useState(false)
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

  async function validar(
    vistaActual = vista,
    direccionesActuales = direcciones
  ) {
    if (!puedeEjecutar || !archivo || ocupado) return
    setOcupado(true)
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

  const faltaDireccionExcel = vista?.filas.some((fila) =>
    (["origen", "destino"] as const).some(
      (campo) =>
        vista.fuentes_direccion[campo] === "excel" &&
        !direcciones[`${fila.numero}-${campo}`]
    )
  )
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
      router.push(
        `/dashboard/cargas/gestion-cargas/${modeloId}/servicios/${carga.id}`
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
    <div className="space-y-5 p-6">
      <header className="flex items-start gap-3">
        <Button
          variant="outline"
          size="icon"
          nativeButton={false}
          render={<Link href="/dashboard/cargas/gestion-cargas" />}
          aria-label="Volver a Gestión de cargas"
        >
          <ArrowLeft />
        </Button>
        <div>
          <h1 className="text-2xl font-semibold">Preparar servicios</h1>
          <p className="text-sm text-muted-foreground">
            Carga el formato publicado, revisa los avisos y corrige las
            direcciones del Excel antes de continuar.
          </p>
        </div>
      </header>
      {puedeEjecutar ? (
        <div className="flex flex-wrap items-end gap-3 rounded-xl border bg-card p-4">
          <div className="space-y-2">
            <Label htmlFor="excel-servicios">Archivo Excel</Label>
            <Input
              id="excel-servicios"
              type="file"
              accept=".xlsx"
              disabled={ocupado}
              onChange={(event) => {
                setArchivo(event.target.files?.[0] ?? null)
                setVista(null)
                setDirecciones({})
                setDireccionActiva(null)
                setError(null)
                setPendienteValidacion(false)
              }}
            />
          </div>
          <Button onClick={() => void validar()} disabled={!archivo || ocupado}>
            {ocupado && <Spinner aria-hidden="true" />}
            {ocupado
              ? "Validando…"
              : vista
                ? "Volver a validar"
                : "Analizar Excel"}
          </Button>
        </div>
      ) : (
        <p role="alert" className="text-sm text-destructive">
          Esta acción requiere el permiso EJECUTAR.
        </p>
      )}
      {error && (
        <p role="alert" className="text-sm text-destructive">
          {error}
        </p>
      )}
      {vista && (
        <section className="space-y-3" aria-busy={ocupado}>
          {puedeEjecutar && (
            <Button onClick={guardar} disabled={!puedeGuardar}>
              {guardandoCarga && <Spinner aria-hidden="true" />}
              {guardandoCarga ? "Guardando carga…" : "Guardar carga y revisar"}
            </Button>
          )}
          {faltaDireccionExcel && (
            <p className="text-sm text-muted-foreground">
              Confirma las direcciones del Excel antes de guardar.
            </p>
          )}
          <h2 className="text-lg font-semibold">
            {vista.modelo} · Formato v{vista.version}
          </h2>
          <p role="status" className="text-sm text-muted-foreground">
            {vista.filas.length} filas · {filasConErrores} con errores
            {pendienteValidacion && " · Hay cambios por validar"}
          </p>
          <div className="flex flex-wrap gap-2 text-xs">
            {vista.clave && (
              <span className="rounded-md bg-emerald-500/10 px-2 py-1">
                Nómina
              </span>
            )}
            <span className="rounded-md bg-sky-500/10 px-2 py-1">Excel</span>
          </div>
          <div className="rounded-lg border bg-card">
            <Table>
              <TableHeader>
                <TableRow>
                  {columnasVisibles?.map((columna) => (
                    <TableHead key={columna.campo}>{columna.titulo}</TableHead>
                  ))}
                  <TableHead>Origen del viaje</TableHead>
                  <TableHead>Destino del viaje</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {vista.filas.map((fila) => {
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
                    const clave = `${fila.numero}-${campo}`
                    const esDireccion =
                      campo === "origen" || campo === "destino"
                    const sinConfirmar =
                      esDireccion &&
                      vista?.fuentes_direccion[campo] === "excel" &&
                      Boolean(fila.datos[campo]) &&
                      !direcciones[clave]
                    const mensaje =
                      fila.errores[campo] ??
                      (sinConfirmar
                        ? "Dirección pendiente de confirmar"
                        : undefined)
                    const valorNomina = fila.pasajero?.[campo]
                    return (
                      <TableCell key={campo} className="min-w-44 align-top">
                        {vista?.clave && valorNomina != null && (
                          <div
                            className={`mb-1 rounded-md bg-emerald-500/10 px-2 py-1 text-xs whitespace-normal ${mensaje && !esDireccion ? "font-semibold ring-1 ring-emerald-500/40" : ""}`}
                          >
                            <span
                              className={
                                mensaje && !esDireccion ? "block" : "sr-only"
                              }
                            >
                              Valor en nómina
                            </span>
                            {textoCelda(valorNomina)}
                          </div>
                        )}
                        <div className="rounded-md bg-sky-500/10 px-2 py-1">
                          {esDireccion && direccionActiva === clave ? (
                            <AddressAutocomplete
                              label={
                                campo === origen
                                  ? "Origen del viaje"
                                  : "Destino del viaje"
                              }
                              initialText={fila.datos[campo]}
                              value={direcciones[clave] ?? null}
                              disabled={
                                ocupado || !sesionExterna || !puedeEjecutar
                              }
                              onChange={(direccion) =>
                                confirmarDireccion(
                                  fila.numero,
                                  campo,
                                  direccion
                                )
                              }
                            />
                          ) : (
                            <span className="whitespace-normal">
                              {esDireccion
                                ? direccion(campo)
                                : textoCelda(fila.datos[campo])}
                            </span>
                          )}
                          {esDireccion &&
                            (mensaje || direccionActiva === clave) && (
                              <Button
                                type="button"
                                size="sm"
                                variant="ghost"
                                disabled={
                                  ocupado || !sesionExterna || !puedeEjecutar
                                }
                                title={
                                  !sesionExterna
                                    ? "Requiere sesión activa en Autocab"
                                    : undefined
                                }
                                onClick={() =>
                                  setDireccionActiva(
                                    direccionActiva === clave ? null : clave
                                  )
                                }
                              >
                                {direcciones[clave]
                                  ? "Dirección confirmada"
                                  : direccionActiva === clave
                                    ? "Cerrar buscador"
                                    : "Buscar en Autocab"}
                              </Button>
                            )}
                          {esDireccion &&
                            direcciones[clave] &&
                            direccionActiva !== clave && (
                              <p className="mt-1 text-xs text-emerald-700 dark:text-emerald-400">
                                Dirección georreferenciada
                              </p>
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
                            <p className="mt-1 text-xs whitespace-normal text-destructive">
                              {mensaje}
                            </p>
                          )}
                        </div>
                      </TableCell>
                    )
                  }

                  return (
                    <TableRow key={fila.numero}>
                      {columnasVisibles?.map(celdaExcel)}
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
                          <TableCell key={campo} className="whitespace-normal">
                            <span
                              className={
                                vista.fuentes_direccion[campo] !== "excel"
                                  ? "inline-block rounded-md bg-emerald-500/10 px-2 py-1"
                                  : "inline-block rounded-md bg-sky-500/10 px-2 py-1"
                              }
                            >
                              {direccion(campo)}
                            </span>
                            {fila.errores_nomina?.[campo] && (
                              <p className="mt-1 text-xs text-destructive">
                                {fila.errores_nomina[campo]}
                              </p>
                            )}
                          </TableCell>
                        )
                      })}
                    </TableRow>
                  )
                })}
              </TableBody>
            </Table>
          </div>
        </section>
      )}
    </div>
  )
}
