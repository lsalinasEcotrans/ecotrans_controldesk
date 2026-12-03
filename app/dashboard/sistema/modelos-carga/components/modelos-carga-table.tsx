"use client"
import * as React from "react"
import {
  PencilSimple,
  Power,
  Eye,
  FilePlus,
  Files,
  DownloadSimple,
} from "@phosphor-icons/react"
import { Badge } from "@/components/ui/badge"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import {
  ContextMenu,
  ContextMenuContent,
  ContextMenuItem,
  ContextMenuSeparator,
  ContextMenuTrigger,
} from "@/components/ui/context-menu"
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
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { Button } from "@/components/ui/button"
import { notify } from "@/lib/toast"
import {
  cambiarActivo,
  consultarFormatos,
  publicarFormato,
  descargarFormato,
} from "../services/modelos-carga-api"
import { FormatoConfiguradorDialog } from "./formato-configurador-dialog"
import type { FormatoCarga } from "../services/modelos-carga-api"
import type { ModeloCarga } from "../types"
import { ChildrenLoader } from "@/components/children-loader"
type Props = {
  modelos: ModeloCarga[]
  isLoading: boolean
  onVer: (m: ModeloCarga) => void
  onEditar: (m: ModeloCarga) => void
  onMutate: () => void
}
type AccionPendiente =
  | { tipo: "activo"; modelo: ModeloCarga }
  | { tipo: "publicar"; modelo: ModeloCarga; version: number }
export default function ModelosCargaTable({
  modelos,
  isLoading,
  onVer,
  onEditar,
  onMutate,
}: Props) {
  const [pendiente, setPendiente] = React.useState<AccionPendiente | null>(null)
  const [procesando, setProcesando] = React.useState(false)
  const [descargandoId, setDescargandoId] = React.useState<number | null>(null)
  const [modeloVersiones, setModeloVersiones] =
    React.useState<ModeloCarga | null>(null)
  const [formatos, setFormatos] = React.useState<FormatoCarga[]>([])
  const [cargandoVersiones, setCargandoVersiones] = React.useState(false)
  const [errorVersiones, setErrorVersiones] = React.useState<string | null>(
    null
  )
  const cargarVersiones = React.useCallback(async (modeloId: number) => {
    setCargandoVersiones(true)
    setErrorVersiones(null)
    try {
      const data = await consultarFormatos(modeloId)
      setFormatos(data.formatos)
    } catch (error) {
      const mensaje =
        error instanceof Error ? error.message : "Error al consultar versiones"
      setErrorVersiones(mensaje)
      notify.error(mensaje)
    } finally {
      setCargandoVersiones(false)
    }
  }, [])
  const abrirVersiones = async (modelo: ModeloCarga) => {
    setModeloVersiones(modelo)
    setFormatos([])
    await cargarVersiones(modelo.id)
  }
  const confirmarAccion = async () => {
    if (!pendiente || procesando) return
    setProcesando(true)
    try {
      if (pendiente.tipo === "activo") {
        const modelo = pendiente.modelo
        await cambiarActivo(modelo.id, !modelo.activo)
        notify.success(modelo.activo ? "Modelo desactivado" : "Modelo activado")
        onMutate()
      }
      if (pendiente.tipo === "publicar") {
        await publicarFormato(pendiente.modelo.id, pendiente.version)
        notify.success(`Versión ${pendiente.version} publicada correctamente`)
        await cargarVersiones(pendiente.modelo.id)
        onMutate()
      }
      setPendiente(null)
    } catch (error) {
      notify.error(
        error instanceof Error
          ? error.message
          : "No se pudo completar la operación"
      )
    } finally {
      setProcesando(false)
    }
  }
  const descargar = async (modeloId: number) => {
    if (descargandoId !== null) return
    setDescargandoId(modeloId)
    try {
      await descargarFormato(modeloId)
      notify.success("Descarga iniciada")
    } catch (error) {
      notify.error(
        error instanceof Error ? error.message : "Error al descargar formato"
      )
    } finally {
      setDescargandoId(null)
    }
  }
  const tituloConfirmacion = () => {
    if (!pendiente) return ""
    switch (pendiente.tipo) {
      case "activo":
        return pendiente.modelo.activo
          ? "¿Desactivar este modelo?"
          : "¿Activar este modelo?"
      case "publicar":
        return `¿Publicar la versión ${pendiente.version}?`
    }
  }
  const descripcionConfirmacion = () => {
    if (!pendiente) return ""
    switch (pendiente.tipo) {
      case "activo":
        return pendiente.modelo.activo
          ? "El modelo dejará de estar disponible para nuevas cargas."
          : "El modelo volverá a estar disponible para nuevas cargas."
      case "publicar":
        return (
          `Se publicará la versión ${pendiente.version} ` +
          "para que sea utilizada como formato vigente. " +
          "Esta operación no se puede deshacer desde esta pantalla."
        )
    }
  }
  const [configuradorAbierto, setConfiguradorAbierto] = React.useState(false)
  const [modeloFormatoId, setModeloFormatoId] = React.useState<number | null>(
    null
  )
  if (isLoading) {
    return <ChildrenLoader />
  }
  if (modelos.length === 0) {
    return (
      <div className="flex flex-col items-center gap-2 p-12 text-center text-sm text-muted-foreground">
        No hay modelos de carga todavía.
      </div>
    )
  }
  return (
    <>
      <div className="overflow-x-auto rounded border">
        <Table className="w-full text-sm">
          <TableHeader className="bg-muted/50">
            <TableRow>
              <TableHead className="px-4 py-3">Nombre</TableHead>
              <TableHead className="px-4 py-3">Tipo</TableHead>
              <TableHead className="px-4 py-3">Convenio</TableHead>
              <TableHead className="px-4 py-3">Activo</TableHead>
              <TableHead className="px-4 py-3">Versión</TableHead>
              <TableHead className="px-4 py-3">Actualizado</TableHead>
              <TableHead className="px-4 py-3">Creado por</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {modelos.map((m) => (
              <ContextMenu key={m.id}>
                <ContextMenuTrigger
                  render={<TableRow className="border-t hover:bg-muted/40" />}
                >
                  <TableCell className="px-4 py-3 font-mono text-xs">
                    {m.nombre}
                  </TableCell>
                  <TableCell className="px-4 py-3 capitalize">
                    {m.tipo}
                  </TableCell>
                  <TableCell className="px-4 py-3">
                    {m.convenio_account_code
                      ? `${m.convenio_account_code} — ${
                          m.convenio_nombre ?? ""
                        }`
                      : "—"}
                  </TableCell>
                  <TableCell className="px-4 py-3">
                    <Badge variant={m.activo ? "default" : "secondary"}>
                      {m.activo ? "Activo" : "Inactivo"}
                    </Badge>
                  </TableCell>
                  <TableCell className="px-4 py-3">{m.version}</TableCell>
                  <TableCell className="px-4 py-3 text-xs text-muted-foreground">
                    {new Date(m.updated_at).toLocaleString("es-CL")}
                  </TableCell>
                  <TableCell className="px-4 py-3 text-xs text-muted-foreground">
                    {m.created_by_nombre ?? "—"}
                  </TableCell>
                </ContextMenuTrigger>
                <ContextMenuContent>
                  <div className="px-2 py-2">
                    <p className="text-[11px] font-medium text-muted-foreground">
                      Modelo seleccionado
                    </p>
                    <p
                      className="truncate text-sm font-semibold"
                      title={m.nombre}
                    >
                      {m.nombre}
                    </p>
                  </div>

                  <ContextMenuSeparator />
                  <ContextMenuItem onClick={() => onVer(m)}>
                    <Eye />
                    Ver
                  </ContextMenuItem>
                  <ContextMenuItem onClick={() => onEditar(m)}>
                    <PencilSimple />
                    Editar
                  </ContextMenuItem>
                  <ContextMenuItem
                    onClick={() =>
                      setPendiente({
                        tipo: "activo",
                        modelo: m,
                      })
                    }
                  >
                    <Power />
                    {m.activo ? "Desactivar" : "Activar"}
                  </ContextMenuItem>
                  <ContextMenuSeparator />
                  <ContextMenuItem
                    onClick={() => {
                      setModeloFormatoId(m.id)
                      setConfiguradorAbierto(true)
                    }}
                  >
                    <FilePlus />
                    Generar formato Excel
                  </ContextMenuItem>
                  <ContextMenuItem onClick={() => abrirVersiones(m)}>
                    <Files />
                    Administrar versiones
                  </ContextMenuItem>
                  <ContextMenuItem
                    disabled={descargandoId !== null}
                    onClick={() => descargar(m.id)}
                  >
                    <DownloadSimple />
                    Descargar publicado
                  </ContextMenuItem>
                </ContextMenuContent>
              </ContextMenu>
            ))}
          </TableBody>
        </Table>
      </div>
      {/* Confirmaciones */}
      <AlertDialog
        open={pendiente !== null}
        onOpenChange={(open) => {
          if (!open && !procesando) {
            setPendiente(null)
          }
        }}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>{tituloConfirmacion()}</AlertDialogTitle>
            <AlertDialogDescription>
              {descripcionConfirmacion()}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={procesando}>
              Cancelar
            </AlertDialogCancel>
            <AlertDialogAction
              disabled={procesando}
              onClick={(event) => {
                event.preventDefault()
                void confirmarAccion()
              }}
            >
              {procesando ? "Procesando..." : "Confirmar"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
      {/* Historial de formatos */}
      <Dialog
        open={modeloVersiones !== null}
        onOpenChange={(open) => {
          if (!open && !procesando) {
            setModeloVersiones(null)
            setFormatos([])
            setErrorVersiones(null)
          }
        }}
      >
        <DialogContent className="sm:max-w-2xl">
          <DialogHeader>
            <DialogTitle>Versiones de formato Excel</DialogTitle>
            <DialogDescription>{modeloVersiones?.nombre}</DialogDescription>
          </DialogHeader>
          <div className="flex items-center justify-between gap-3">
            <p className="text-sm text-muted-foreground">
              Historial de formatos generados y publicados.
            </p>
            <Button
              size="sm"
              variant="outline"
              disabled={cargandoVersiones}
              onClick={() => {
                if (modeloVersiones) {
                  void cargarVersiones(modeloVersiones.id)
                }
              }}
            >
              Actualizar
            </Button>
          </div>
          <div className="max-h-105 overflow-auto rounded-md border">
            {cargandoVersiones ? (
              <p className="p-6 text-center text-sm text-muted-foreground">
                Cargando versiones…
              </p>
            ) : errorVersiones ? (
              <p className="p-6 text-center text-sm text-destructive">
                {errorVersiones}
              </p>
            ) : formatos.length === 0 ? (
              <p className="p-6 text-center text-sm text-muted-foreground">
                Este modelo todavía no tiene formatos generados.
              </p>
            ) : (
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Versión</TableHead>
                    <TableHead>Estado</TableHead>
                    <TableHead>Creado</TableHead>
                    <TableHead className="text-right">Acción</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {formatos.map((formato) => {
                    const ultimaPublicada = formatos
                      .filter((f) => f.estado === "PUBLICADO")
                      .reduce((max, f) => Math.max(max, f.version), 0)
                    const puedePublicar =
                      formato.estado === "BORRADOR" &&
                      formato.version > ultimaPublicada
                    return (
                      <TableRow key={formato.id}>
                        <TableCell className="font-medium">
                          v{formato.version}
                        </TableCell>
                        <TableCell>
                          <Badge
                            variant={
                              formato.estado === "PUBLICADO"
                                ? "default"
                                : "secondary"
                            }
                          >
                            {formato.estado}
                          </Badge>
                        </TableCell>
                        <TableCell className="text-xs text-muted-foreground">
                          {new Date(formato.created_at).toLocaleString("es-CL")}
                        </TableCell>
                        <TableCell className="text-right">
                          {puedePublicar ? (
                            <Button
                              size="sm"
                              variant="outline"
                              disabled={procesando}
                              onClick={() => {
                                if (!modeloVersiones) return
                                setPendiente({
                                  tipo: "publicar",
                                  modelo: modeloVersiones,
                                  version: formato.version,
                                })
                              }}
                            >
                              Publicar
                            </Button>
                          ) : formato.estado === "PUBLICADO" ? (
                            <span className="text-xs text-muted-foreground">
                              Publicada
                            </span>
                          ) : (
                            <span className="text-xs text-muted-foreground">
                              Versión anterior
                            </span>
                          )}
                        </TableCell>
                      </TableRow>
                    )
                  })}
                </TableBody>
              </Table>
            )}
          </div>
        </DialogContent>
      </Dialog>

      <FormatoConfiguradorDialog
        open={configuradorAbierto}
        onOpenChange={setConfiguradorAbierto}
        modeloId={modeloFormatoId}
        onGenerado={() => {
          onMutate()
          if (modeloVersiones && modeloVersiones.id === modeloFormatoId) {
            void cargarVersiones(modeloVersiones.id)
          }
        }}
      />
    </>
  )
}
