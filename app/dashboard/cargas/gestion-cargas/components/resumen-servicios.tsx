"use client"

import Link from "next/link"
import { useEffect, useRef, useState } from "react"
import { usePathname, useRouter } from "next/navigation"
import useSWR from "swr"
import {
  ArrowLeft,
  CaretDown,
  Car,
  Code,
  CheckCircle,
  WarningCircle,
  PaperPlaneTilt,
} from "@phosphor-icons/react"
import { useUser } from "@/components/user-provider"
import { Button } from "@/components/ui/button"
import { notify } from "@/lib/toast"
import { Spinner } from "@/components/ui/spinner"
import { Badge } from "@/components/ui/badge"
import { ChildrenLoader } from "@/components/children-loader"
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import {
  consultarResumenServicios,
  enviarCargaAutocab,
  type ResumenCargaServicios,
} from "../services/servicios-api"

function fechaServicio(fecha: string | null | undefined, breve = false) {
  if (!fecha) return "Sin fecha"
  if (!/^\d{4}-\d{2}-\d{2}$/.test(fecha)) return fecha
  const dia = new Date(`${fecha}T12:00:00Z`)
  if (!Number.isFinite(dia.getTime())) return fecha
  return new Intl.DateTimeFormat(
    "es-CL",
    breve
      ? { day: "numeric", month: "short", timeZone: "America/Santiago" }
      : { dateStyle: "long", timeZone: "America/Santiago" }
  ).format(dia)
}

function direccion(valor: unknown) {
  if (typeof valor === "string") return valor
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

export function ResumenServicios({
  modeloId,
  cargaId,
  integrado = false,
}: {
  modeloId: string
  cargaId: string
  integrado?: boolean
}) {
  const { user, hasPermiso, loading } = useUser()
  const pathname = usePathname()
  const router = useRouter()
  const puedeVer = hasPermiso("cargas.gestion-cargas", "VER")
  const puedeEjecutar = hasPermiso("cargas.gestion-cargas", "EJECUTAR")
  const [servicioJson, setServicioJson] = useState<
    ResumenCargaServicios["servicios"][number] | null
  >(null)
  const [horario, setHorario] = useState("")
  const [expandidos, setExpandidos] = useState<number[]>([])
  const [enviando, setEnviando] = useState(false)
  const envioEnCurso = useRef(false)
  const [confirmarEnvio, setConfirmarEnvio] = useState(false)
  const [resultadoEnvio, setResultadoEnvio] = useState<Awaited<
    ReturnType<typeof enviarCargaAutocab>
  > | null>(null)
  const [errorEnvio, setErrorEnvio] = useState<string | null>(null)
  const { data, error, isLoading, mutate } = useSWR(
    !loading && puedeVer ? ["resumen-carga", modeloId, cargaId] : null,
    () => consultarResumenServicios(modeloId, cargaId)
  )

  useEffect(() => {
    if (!loading && !puedeVer) {
      router.replace(
        `/dashboard/sin-acceso?from=${encodeURIComponent(pathname)}`
      )
    }
  }, [loading, puedeVer, pathname, router])

  if (loading || isLoading) return <ChildrenLoader title="resumen de carga" />
  if (!puedeVer) return null
  if (error || !data)
    return (
      <p className="p-6 text-sm text-destructive" role="alert">
        {error?.message ?? "No se encontró la carga."}
      </p>
    )

  const total = data.servicios.reduce(
    (suma, servicio) => suma + servicio.pasajeros.length,
    0
  )

  const puedeEnviar =
    puedeEjecutar &&
    user?.api_externa === true &&
    ["PENDIENTE_ENVIO", "PARCIAL"].includes(data.estado) &&
    data.servicios.some((servicio) => servicio.estado === "PENDIENTE")

  async function enviar() {
    if (!puedeEnviar || envioEnCurso.current) return
    envioEnCurso.current = true
    setConfirmarEnvio(false)
    setResultadoEnvio(null)
    setErrorEnvio(null)
    setEnviando(true)
    try {
      const resultado = await enviarCargaAutocab(modeloId, cargaId)
      setResultadoEnvio(resultado)
      const mensaje = `${resultado.enviados} enviados · ${resultado.fallidos} con error · ${resultado.pendientes} pendientes`
      if (resultado.fallidos) notify.error(mensaje)
      else notify.success(mensaje)
    } catch (error) {
      const mensaje =
        error instanceof Error ? error.message : "No se pudo confirmar el envío"
      setErrorEnvio(mensaje)
      notify.error(mensaje)
    } finally {
      await mutate().catch(() => undefined)
      envioEnCurso.current = false
      setEnviando(false)
    }
  }

  const horaServicio = (servicio: ResumenCargaServicios["servicios"][number]) =>
    servicio.pasajeros[0]?.hora?.slice(0, 5) || "Sin hora"
  const horarios = new Map<string, number>()
  for (const servicio of data.servicios) {
    const hora = horaServicio(servicio)
    horarios.set(hora, (horarios.get(hora) ?? 0) + 1)
  }
  const visibles = data.servicios.filter(
    (servicio) => !horario || horaServicio(servicio) === horario
  )
  const porFecha = new Map<string, typeof visibles>()
  for (const servicio of visibles) {
    const fecha = servicio.pasajeros[0]?.fecha ?? ""
    const servicios = porFecha.get(fecha) ?? []
    servicios.push(servicio)
    porFecha.set(fecha, servicios)
  }
  const pendientes = data.servicios.filter(
    (servicio) => servicio.estado === "PENDIENTE"
  ).length
  const confirmados = data.servicios.filter(
    (servicio) => servicio.estado === "ENVIADO"
  ).length
  const todosExpandidos =
    visibles.length > 0 &&
    visibles.every(({ orden }) => expandidos.includes(orden))

  return (
    <div className={integrado ? "space-y-6" : "space-y-6 p-6"}>
      <header className="flex flex-wrap items-center justify-between gap-4 rounded-xl border bg-card p-4">
        <div className="flex items-start gap-3">
          {!integrado && (
            <Button
              variant="outline"
              size="icon"
              nativeButton={false}
              render={<Link href="/dashboard/cargas/gestion-cargas" />}
              aria-label="Volver a Gestión de cargas"
            >
              <ArrowLeft />
            </Button>
          )}
          <div>
            {integrado ? (
              <h2 className="text-lg font-semibold">Servicios preparados</h2>
            ) : (
              <h1 className="text-2xl font-semibold">Servicios preparados</h1>
            )}
            <p className="text-sm text-muted-foreground">
              {data.modelo} · Formato v{data.version} · {data.archivo}
            </p>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Badge
            variant="secondary"
            className={
              data.estado === "PENDIENTE_ENVIO"
                ? "bg-amber-500/10 text-amber-700 dark:text-amber-400"
                : undefined
            }
          >
            {data.estado === "PENDIENTE_ENVIO"
              ? "Pendiente de envío"
              : data.estado}
          </Badge>
          {puedeEjecutar && (
            <div className="flex flex-wrap items-center justify-end gap-3">
              <AlertDialog
                open={confirmarEnvio}
                onOpenChange={setConfirmarEnvio}
              >
                <AlertDialogTrigger
                  render={
                    <Button
                      disabled={!puedeEnviar || enviando}
                      title={
                        user?.api_externa !== true
                          ? "Requiere sesión activa en Autocab"
                          : undefined
                      }
                    />
                  }
                >
                  {enviando ? (
                    <Spinner aria-hidden="true" />
                  ) : (
                    <PaperPlaneTilt />
                  )}
                  {enviando
                    ? "Enviando a Autocab…"
                    : puedeEnviar
                      ? `Crear ${pendientes} ${pendientes === 1 ? "servicio" : "servicios"} en Autocab`
                      : "Enviar a Autocab"}
                </AlertDialogTrigger>
                <AlertDialogContent>
                  <AlertDialogHeader>
                    <AlertDialogTitle>
                      Confirmar envío a Autocab
                    </AlertDialogTitle>
                    <AlertDialogDescription>
                      Se enviarán {pendientes}{" "}
                      {pendientes === 1
                        ? "servicio pendiente"
                        : "servicios pendientes"}{" "}
                      del modelo {data.modelo}.
                      {horario &&
                        " El filtro por horario solo afecta lo que ves en pantalla."}
                    </AlertDialogDescription>
                  </AlertDialogHeader>
                  <AlertDialogFooter>
                    <AlertDialogCancel>Volver</AlertDialogCancel>
                    <AlertDialogAction
                      disabled={!puedeEnviar || enviando}
                      onClick={() => void enviar()}
                    >
                      <PaperPlaneTilt /> Confirmar envío
                    </AlertDialogAction>
                  </AlertDialogFooter>
                </AlertDialogContent>
              </AlertDialog>
            </div>
          )}
        </div>
      </header>
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <div className="rounded-xl border bg-card p-4">
          <p className="text-sm text-muted-foreground">Total servicios</p>
          <p className="text-2xl font-semibold">{data.servicios.length}</p>
        </div>
        <div className="rounded-xl border bg-card p-4">
          <p className="text-sm text-muted-foreground">Total pasajeros</p>
          <p className="text-2xl font-semibold tabular-nums">{total}</p>
        </div>
        <div className="rounded-xl border bg-card p-4">
          <p className="text-sm text-muted-foreground">Pendientes de envío</p>
          <p className="text-2xl font-semibold text-amber-700 tabular-nums dark:text-amber-400">
            {pendientes}
          </p>
        </div>
        <div className="rounded-xl border bg-card p-4">
          <p className="text-sm text-muted-foreground">
            Confirmados en Autocab
          </p>
          <p className="text-2xl font-semibold text-emerald-700 tabular-nums dark:text-emerald-400">
            {confirmados}
          </p>
        </div>
      </div>
      {enviando && (
        <div
          role="status"
          className="flex items-start gap-3 rounded-xl border bg-muted/30 p-4"
        >
          <Spinner className="mt-0.5" aria-hidden="true" />
          <div>
            <p className="font-semibold">Enviando servicios a Autocab</p>
            <p className="text-sm text-muted-foreground">
              Esperando la confirmación de las reservas.
            </p>
          </div>
        </div>
      )}
      {!enviando && resultadoEnvio && (
        <section
          aria-label="Resultado del envío"
          className="space-y-3 rounded-xl border bg-card p-4"
        >
          <h2 className="flex items-center gap-2 font-semibold">
            {resultadoEnvio.fallidos || resultadoEnvio.pendientes ? (
              <WarningCircle
                className="size-5 text-amber-600"
                aria-hidden="true"
              />
            ) : (
              <CheckCircle
                className="size-5 text-emerald-600"
                aria-hidden="true"
              />
            )}
            Resultado del último envío
          </h2>
          <dl className="grid grid-cols-3 gap-2 text-sm">
            <div className="rounded-lg bg-muted/40 p-2 sm:p-3">
              <dt>Confirmados</dt>
              <dd className="text-xl font-semibold text-emerald-700 dark:text-emerald-400">
                {resultadoEnvio.enviados}
              </dd>
            </div>
            <div className="rounded-lg bg-muted/40 p-2 sm:p-3">
              <dt>Con error</dt>
              <dd className="text-xl font-semibold text-destructive">
                {resultadoEnvio.fallidos}
              </dd>
            </div>
            <div className="rounded-lg bg-muted/40 p-2 sm:p-3">
              <dt>Pendientes</dt>
              <dd className="text-xl font-semibold">
                {resultadoEnvio.pendientes}
              </dd>
            </div>
          </dl>
          {resultadoEnvio.requiere_revision && (
            <p
              role="alert"
              className="text-sm text-amber-700 dark:text-amber-400"
            >
              Autocab no confirmó una reserva. Revisa su estado en Autocab y el
              detalle del servicio antes de reintentarlo.
            </p>
          )}
          <p className="text-sm text-muted-foreground">
            Abre cada servicio para consultar su ID de reserva o el detalle del
            error.
          </p>
        </section>
      )}
      {!enviando && errorEnvio && (
        <p
          role="alert"
          className="rounded-lg border border-destructive/40 p-4 text-sm text-destructive"
        >
          {errorEnvio}
        </p>
      )}
      {puedeEjecutar && user?.api_externa !== true && pendientes > 0 && (
        <p className="rounded-lg border bg-muted/40 px-4 py-3 text-sm text-muted-foreground">
          Inicia sesión en Autocab para crear los servicios pendientes.
        </p>
      )}
      {data.estado === "ENVIANDO" && !enviando && (
        <p className="text-sm text-muted-foreground">
          La carga está en envío o tiene un envío interrumpido. Verifica su
          estado antes de volver a enviarla.
        </p>
      )}
      <div className="flex flex-wrap items-center gap-2">
        <Button
          size="sm"
          variant={horario ? "ghost" : "secondary"}
          aria-pressed={!horario}
          onClick={() => setHorario("")}
        >
          Todos ({data.servicios.length})
        </Button>
        {[...horarios]
          .sort(([a], [b]) => a.localeCompare(b))
          .map(([hora, cantidad]) => (
            <Button
              key={hora}
              size="sm"
              variant={horario === hora ? "secondary" : "ghost"}
              aria-pressed={horario === hora}
              onClick={() => setHorario(hora)}
            >
              {hora} ({cantidad})
            </Button>
          ))}
        <Button
          className="ml-auto"
          size="sm"
          variant="outline"
          disabled={!visibles.length}
          onClick={() =>
            setExpandidos((actual) =>
              todosExpandidos
                ? actual.filter(
                    (orden) =>
                      !visibles.some((servicio) => servicio.orden === orden)
                  )
                : [
                    ...new Set([
                      ...actual,
                      ...visibles.map(({ orden }) => orden),
                    ]),
                  ]
            )
          }
        >
          {todosExpandidos ? "Contraer todos" : "Expandir todos"}
        </Button>
      </div>
      {[...porFecha].map(([fecha, servicios]) => (
        <section key={fecha} className="space-y-2">
          <h2 className="text-xs font-medium text-muted-foreground">
            {fechaServicio(fecha)}
          </h2>
          {servicios.map((servicio) => {
            const abierto = expandidos.includes(servicio.orden)
            const origen = direccion(servicio.pasajeros[0]?.origen)
            const origenComun =
              origen !== "—" &&
              servicio.pasajeros.every(
                (pasajero) => direccion(pasajero.origen) === origen
              )
            return (
              <section
                key={servicio.orden}
                className="rounded-xl border bg-card"
              >
                <button
                  type="button"
                  aria-expanded={abierto}
                  aria-controls={`detalle-servicio-${servicio.orden}`}
                  className="flex w-full items-center gap-3 rounded-xl p-4 text-left hover:bg-muted/40 focus-visible:outline-2 focus-visible:outline-ring"
                  onClick={() =>
                    setExpandidos((actual) =>
                      abierto
                        ? actual.filter((id) => id !== servicio.orden)
                        : [...actual, servicio.orden]
                    )
                  }
                >
                  <Car className="size-5 shrink-0" aria-hidden="true" />
                  <span className="flex-1">
                    <span className="block font-semibold">
                      {servicio.grupo
                        ? `Grupo ${servicio.grupo}`
                        : `Servicio ${servicio.orden}`}
                    </span>
                    <span className="block text-xs text-muted-foreground">
                      {servicio.pasajeros.length}{" "}
                      {servicio.pasajeros.length === 1
                        ? "pasajero"
                        : "pasajeros"}
                    </span>
                  </span>
                  <span className="text-right text-sm">
                    <span className="block font-medium">
                      {horaServicio(servicio)}
                    </span>
                    <span className="block text-xs text-muted-foreground">
                      {fechaServicio(servicio.pasajeros[0]?.fecha, true)}
                    </span>
                  </span>
                  <CaretDown
                    className={`size-4 shrink-0 ${abierto ? "rotate-180" : ""}`}
                    aria-hidden="true"
                  />
                </button>
                <div
                  id={`detalle-servicio-${servicio.orden}`}
                  hidden={!abierto}
                  className="space-y-3 border-t p-4"
                >
                  {user?.es_superusuario === true && (
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => setServicioJson(servicio)}
                    >
                      <Code aria-hidden="true" /> Ver JSON
                    </Button>
                  )}
                  {servicio.reserva_autocab_id && (
                    <p className="text-sm text-muted-foreground">
                      Reserva en Autocab #{servicio.reserva_autocab_id}
                    </p>
                  )}
                  {servicio.error_envio && (
                    <p className="text-sm text-destructive" role="alert">
                      {servicio.error_envio}
                    </p>
                  )}
                  {origenComun && (
                    <p className="text-sm">
                      <span className="block text-xs font-medium text-emerald-700 dark:text-emerald-400">
                        Origen común
                      </span>
                      {origen}
                    </p>
                  )}
                  <ol className="divide-y">
                    {servicio.pasajeros.map((pasajero, indice) => (
                      <li
                        key={pasajero.fila}
                        className="space-y-1 py-2 text-sm"
                      >
                        <p className="font-medium">
                          {indice + 1}.{" "}
                          {pasajero.nombre ||
                            `Pasajero de fila ${pasajero.fila}`}
                        </p>
                        <p className="text-muted-foreground">
                          {!origenComun && `${direccion(pasajero.origen)} → `}
                          {direccion(pasajero.destino)}
                        </p>
                        {(pasajero.fecha || pasajero.hora) && (
                          <p className="text-muted-foreground">
                            {pasajero.fecha} {pasajero.hora?.slice(0, 5)}
                          </p>
                        )}
                      </li>
                    ))}
                  </ol>
                </div>
              </section>
            )
          })}
        </section>
      ))}
      <Dialog
        open={user?.es_superusuario === true && servicioJson !== null}
        onOpenChange={(open) => {
          if (!open) setServicioJson(null)
        }}
      >
        <DialogContent className="min-w-0 sm:max-w-3xl">
          <DialogHeader>
            <DialogTitle>
              {servicioJson?.grupo
                ? `JSON del grupo ${servicioJson.grupo}`
                : `JSON del servicio ${servicioJson?.orden ?? ""}`}
            </DialogTitle>
            <DialogDescription>
              {servicioJson?.autocab
                ? "Vista previa del cuerpo de creación en Autocab."
                : "El cuerpo de creación aún no está disponible."}
            </DialogDescription>
          </DialogHeader>
          {servicioJson?.autocab ? (
            <pre
              tabIndex={0}
              aria-label="JSON para Autocab"
              className="max-h-[55vh] min-w-0 overflow-auto rounded-lg border bg-muted/40 p-4 text-xs"
            >
              {JSON.stringify(servicioJson.autocab, null, 2)}
            </pre>
          ) : (
            servicioJson && (
              <p role="status" className="text-sm text-muted-foreground">
                {servicioJson.error_autocab ??
                  "No se pudo preparar el JSON para Autocab."}
              </p>
            )
          )}
        </DialogContent>
      </Dialog>
      <footer className="flex flex-wrap items-center justify-between gap-3 border-t pt-4">
        <p role="status" className="text-sm text-muted-foreground">
          {visibles.length} de {data.servicios.length} servicios
        </p>
      </footer>
    </div>
  )
}
