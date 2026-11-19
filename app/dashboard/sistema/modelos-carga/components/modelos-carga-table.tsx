"use client"

import * as React from "react"
import {
  PencilSimple,
  Power,
  Eye,
  DotsThreeVertical,
} from "@phosphor-icons/react"

import { Button } from "@/components/ui/button"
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
import { notify } from "@/lib/toast"
import { cambiarActivo } from "../services/modelos-carga-api"
import type { ModeloCarga } from "../types"

type Props = {
  modelos: ModeloCarga[]
  isLoading: boolean
  onVer: (m: ModeloCarga) => void
  onEditar: (m: ModeloCarga) => void
  onMutate: () => void
}

export default function ModelosCargaTable({
  modelos,
  isLoading,
  onVer,
  onEditar,
  onMutate,
}: Props) {
  const [pendiente, setPendiente] = React.useState<ModeloCarga | null>(null)

  const confirmar = async () => {
    if (!pendiente) return
    try {
      await cambiarActivo(pendiente.id, !pendiente.activo)
      notify.success(
        pendiente.activo ? "Modelo desactivado" : "Modelo activado"
      )
      onMutate()
    } catch (e: any) {
      notify.error(e.message || "Error al cambiar estado")
    } finally {
      setPendiente(null)
    }
  }

  if (isLoading) {
    return (
      <div className="flex flex-col gap-2 p-4 text-sm text-muted-foreground">
        Cargando modelos…
      </div>
    )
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
      <div className="rounded-md border">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Nombre</TableHead>
              <TableHead>Tipo</TableHead>
              <TableHead>Convenio</TableHead>
              <TableHead>Activo</TableHead>
              <TableHead>Versión</TableHead>
              <TableHead>Actualizado</TableHead>
              <TableHead>Creado por</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {modelos.map((m) => (
              <ContextMenu key={m.id}>
                <ContextMenuTrigger
                  render={<TableRow className="cursor-default" />}
                >
                  <TableCell className="font-medium">{m.nombre}</TableCell>
                  <TableCell className="capitalize">{m.tipo}</TableCell>
                  <TableCell>
                    {m.convenio_account_code
                      ? `${m.convenio_account_code} — ${m.convenio_nombre ?? ""}`
                      : "—"}
                  </TableCell>
                  <TableCell>
                    <Badge variant={m.activo ? "default" : "secondary"}>
                      {m.activo ? "Activo" : "Inactivo"}
                    </Badge>
                  </TableCell>
                  <TableCell>{m.version}</TableCell>
                  <TableCell className="text-xs text-muted-foreground">
                    {new Date(m.updated_at).toLocaleString("es-CL")}
                  </TableCell>
                  <TableCell className="text-xs text-muted-foreground">
                    {m.created_by_nombre ?? "—"}
                  </TableCell>
                </ContextMenuTrigger>
                <ContextMenuContent>
                  <ContextMenuItem onClick={() => onVer(m)}>
                    <Eye /> Ver
                  </ContextMenuItem>
                  <ContextMenuItem onClick={() => onEditar(m)}>
                    <PencilSimple /> Editar
                  </ContextMenuItem>
                  <ContextMenuItem onClick={() => setPendiente(m)}>
                    <Power /> {m.activo ? "Desactivar" : "Activar"}
                  </ContextMenuItem>
                </ContextMenuContent>
              </ContextMenu>
            ))}
          </TableBody>
        </Table>
      </div>

      <AlertDialog
        open={!!pendiente}
        onOpenChange={(o) => !o && setPendiente(null)}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>
              ¿{pendiente?.activo ? "Desactivar" : "Activar"} este modelo?
            </AlertDialogTitle>
            <AlertDialogDescription>
              {pendiente?.activo
                ? "El modelo dejará de estar disponible para nuevas cargas."
                : "El modelo volverá a estar disponible para nuevas cargas."}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancelar</AlertDialogCancel>
            <AlertDialogAction onClick={confirmar}>Confirmar</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  )
}
