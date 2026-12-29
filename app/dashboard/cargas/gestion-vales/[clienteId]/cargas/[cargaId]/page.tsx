"use client"

import Link from "next/link"
import { useParams } from "next/navigation"
import { useRef, useState } from "react"
import { ArrowLeft, Code } from "@phosphor-icons/react"
import { notify } from "@/lib/toast"
import { enviarVales } from "../../../services/gestion-vales-api"
import {
  AlertDialog,
  AlertDialogContent,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogCancel,
  AlertDialogAction,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog"
import { useUser } from "@/components/user-provider"
import { ChildrenLoader } from "@/components/children-loader"
import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog"
import { useResumenVales } from "../../../hooks/use-gestion-vales"

function importe(valor: string) {
  return "$" + valor.replace(/(\.\d*?[1-9])0+$|\.0+$/, "$1").replace(".", ",")
}

export default function ResumenCargaVales() {
  const { clienteId, cargaId } = useParams<{
    clienteId: string
    cargaId: string
  }>()
  const { user, hasPermiso } = useUser()
  const enCurso = useRef(false)
  const [enviando, setEnviando] = useState(false)
  const [confirmar, setConfirmar] = useState(false)
  const [fila, setFila] = useState<number | null>(null)
  const puedeVerJson = user?.es_superusuario === true
  const { resumen, detalle } = useResumenVales(
    clienteId,
    cargaId,
    puedeVerJson ? fila : null
  )
  const carga = resumen.data
  const seleccionado = carga?.vales.find((v) => v.fila === fila)

  const pendientes =
    carga?.vales.filter((v) => v.estado === "PENDIENTE" || v.estado === "ERROR")
      .length ?? 0
  const limite = carga?.limite_envio ?? 3
  const enviados =
    carga?.vales.filter((v) => v.estado === "ENVIADO").length ?? 0
  const puedeEnviar =
    hasPermiso("cargas.gestion-vales", "EJECUTAR") && user?.api_externa === true
  async function enviar() {
    if (!puedeEnviar || enCurso.current || !pendientes) return
    enCurso.current = true
    setConfirmar(false)
    setEnviando(true)
    try {
      let restantes = pendientes
      let confirmados = 0
      while (restantes > 0) {
        const resultado = await enviarVales(clienteId, cargaId)
        confirmados += resultado.enviados
        const actual = await resumen.mutate()
        if (resultado.error) {
          notify.error(resultado.error)
          return
        }
        if (!actual || resultado.enviados <= 0)
          throw new Error("No se pudo verificar el progreso del envío")
        const siguientes = actual.vales.filter(
          (v) => v.estado === "PENDIENTE" || v.estado === "ERROR"
        ).length
        if (siguientes >= restantes)
          throw new Error(
            "El resumen no confirmó el avance. Revisa la carga antes de continuar."
          )
        restantes = siguientes
        if (restantes > 0)
          await new Promise((resolve) => setTimeout(resolve, 500))
      }
      notify.success(`Vales enviados a Autocab: ${confirmados}`)
    } catch (e) {
      notify.error(
        e instanceof Error ? e.message : "No se pudo confirmar el envío"
      )
    } finally {
      await Promise.allSettled([resumen.mutate(), detalle.mutate()])
      enCurso.current = false
      setEnviando(false)
    }
  }

  return (
    <main className="space-y-5 p-4 sm:p-6">
      <Link
        href={`/dashboard/cargas/gestion-vales/${clienteId}/pendientes`}
        className="inline-flex items-center gap-2 text-sm hover:underline"
      >
        <ArrowLeft /> Historial de cargas
      </Link>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-semibold">
          Resumen de la carga #{cargaId}
        </h1>
        {hasPermiso("cargas.gestion-vales", "EJECUTAR") &&
          (pendientes > 0 || enviando) && (
            <AlertDialog open={confirmar} onOpenChange={setConfirmar}>
              <AlertDialogTrigger
                render={
                  <Button
                    disabled={!puedeEnviar || enviando || !!resumen.error}
                    title={
                      !puedeEnviar
                        ? "Requiere sesión activa en Autocab"
                        : undefined
                    }
                  />
                }
              >
                {enviando ? "Enviando…" : "Enviar a Autocab"}
              </AlertDialogTrigger>
              <AlertDialogContent>
                <AlertDialogHeader>
                  <AlertDialogTitle>Enviar vales a Autocab</AlertDialogTitle>
                  <AlertDialogDescription>
                    Se procesarán {pendientes} vales de la carga #{cargaId} para{" "}
                    {carga?.cliente} en grupos de hasta {limite}. Confirma que
                    revisaste los importes y recorridos.
                  </AlertDialogDescription>
                </AlertDialogHeader>
                <AlertDialogFooter>
                  <AlertDialogCancel>Cancelar</AlertDialogCancel>
                  <AlertDialogAction onClick={enviar}>
                    Confirmar envío
                  </AlertDialogAction>
                </AlertDialogFooter>
              </AlertDialogContent>
            </AlertDialog>
          )}
      </div>
      {resumen.isLoading ? (
        <ChildrenLoader title="resumen de vales" />
      ) : resumen.error || !carga ? (
        <div role="alert" className="space-y-3">
          <p>{resumen.error?.message ?? "Carga no disponible"}</p>
          <Button onClick={() => resumen.mutate()}>Reintentar</Button>
        </div>
      ) : (
        <section className="rounded-xl border bg-card">
          <header className="flex flex-wrap items-center justify-between gap-4 border-b p-5">
            <div className="min-w-0">
              <h2 className="font-semibold">{carga.cliente}</h2>
              <p className="text-sm break-words text-muted-foreground">
                {carga.archivo}
              </p>
            </div>
            <div className="text-right">
              <p className="text-sm text-muted-foreground">
                {enviados} de {carga.vales.length} enviados · {pendientes}{" "}
                disponibles para envío
              </p>
              <p className="text-xl font-semibold tabular-nums">
                {importe(carga.total)}
              </p>
            </div>
          </header>
          <div className="space-y-2 border-b px-5 py-3" role="status">
            <p className="text-sm font-medium">
              {enviando
                ? "Enviando a Autocab…"
                : enviados === carga.vales.length
                  ? "Carga enviada"
                  : "Progreso del envío"}{" "}
              · {enviados} de {carga.vales.length}
            </p>
            <progress
              className="h-2 w-full accent-primary"
              aria-label="Vales enviados"
              value={enviados}
              max={carga.vales.length}
            />
          </div>
          <div className="divide-y">
            {carga.vales.map((v) => (
              <article
                key={v.fila}
                className="flex flex-wrap items-center gap-4 p-4"
              >
                <div className="min-w-0 flex-1 basis-64">
                  <h3 className="font-medium">
                    Vale {v.vale || "· Fila " + v.fila} ·{" "}
                    {v.pasajero || "Sin pasajero"}
                  </h3>
                  <p className="text-sm text-muted-foreground">
                    {v.fecha} · Móvil {v.movil} · {v.tarifa}
                  </p>
                  <p className="text-sm">
                    {v.estado === "ENVIADO"
                      ? `Enviado · ID ${v.autocab_id}`
                      : v.estado === "PENDIENTE"
                        ? "Pendiente"
                        : v.estado === "ERROR"
                          ? "Rechazado"
                          : "Verificar en Autocab antes de reintentar"}
                  </p>
                  {v.error_envio && (
                    <p className="text-sm text-destructive">{v.error_envio}</p>
                  )}
                  <details className="mt-2 text-sm">
                    <summary className="cursor-pointer">Ver recorrido</summary>
                    <ol className="mt-2 space-y-1">
                      {v.recorrido.map((punto, i) => (
                        <li key={i}>
                          {i === 0
                            ? "Origen"
                            : i === v.recorrido.length - 1
                              ? "Destino"
                              : "Parada " + i}{" "}
                          · {punto}
                        </li>
                      ))}
                    </ol>
                  </details>
                </div>
                <strong className="tabular-nums">{importe(v.total)}</strong>
                {puedeVerJson && (
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => setFila(v.fila)}
                  >
                    <Code /> Ver JSON
                  </Button>
                )}
              </article>
            ))}
          </div>
        </section>
      )}
      <Dialog
        open={puedeVerJson && seleccionado != null}
        onOpenChange={(open) => {
          if (!open) setFila(null)
        }}
      >
        <DialogContent className="max-h-[90dvh] overflow-hidden sm:max-w-2xl">
          <DialogHeader>
            <DialogTitle>
              JSON del vale {seleccionado?.vale || seleccionado?.fila}
            </DialogTitle>
            <DialogDescription>
              Vista previa de Autocab · Fila {fila} del Excel
            </DialogDescription>
          </DialogHeader>
          {detalle.error ? (
            <p role="alert">{detalle.error.message}</p>
          ) : detalle.data ? (
            <div className="max-h-[65dvh] space-y-3 overflow-auto">
              {detalle.data.pendientes.length > 0 && (
                <ul className="rounded-lg bg-amber-500/10 p-3 text-sm">
                  {detalle.data.pendientes.map((aviso) => (
                    <li key={aviso}>{aviso}</li>
                  ))}
                </ul>
              )}
              <pre className="max-h-[65dvh] overflow-auto rounded-lg bg-muted p-4 text-xs">
                {JSON.stringify(detalle.data.reserva, null, 2)}
              </pre>
            </div>
          ) : (
            <ChildrenLoader title="JSON del vale" />
          )}
        </DialogContent>
      </Dialog>
    </main>
  )
}
