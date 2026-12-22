"use client"

import { useState } from "react"
import { CircleNotch } from "@phosphor-icons/react"
import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import SeleccionarOperadores from "./seleccionar-operadores"
import { dia, hora, type TurnoActual } from "../turnos-types"

export type AccionTurno = "iniciar" | "incorporarme" | "participantes" | "salir"

type Props = {
  accion: AccionTurno
  data: TurnoActual
  usuarioId: number
  usuarioNombre: string
  ocupado: boolean
  cerrar: () => void
  confirmar: (ids: number[]) => Promise<void>
}

export default function TurnoDialog({
  accion,
  data,
  usuarioId,
  usuarioNombre,
  ocupado,
  cerrar,
  confirmar,
}: Props) {
  const [seleccionados, setSeleccionados] = useState(
    accion === "iniciar" ? [usuarioId] : []
  )
  const horario = data.turno ?? data.horario
  const titulos = {
    iniciar: "Iniciar turno",
    incorporarme: "Incorporarme al turno",
    participantes: "Incorporar operadores",
    salir: "Registrar salida",
  }
  return (
    <Dialog
      open
      onOpenChange={(open) => {
        if (!open && !ocupado) cerrar()
      }}
    >
      <DialogContent showCloseButton={!ocupado} className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>{titulos[accion]}</DialogTitle>
          <DialogDescription>
            Turno {horario.nombre.toLowerCase()} ·{" "}
            {dia(horario.fecha_operacional)} · {hora(horario.inicio_programado)}
            –{hora(horario.termino_programado)}
          </DialogDescription>
        </DialogHeader>
        {accion === "iniciar" && (
          <div className="rounded-lg border bg-muted/30 p-3 text-sm">
            Responsable de apertura <strong>{usuarioNombre}</strong>
          </div>
        )}
        {(accion === "iniciar" || accion === "participantes") && (
          <SeleccionarOperadores
            seleccionados={seleccionados}
            onChange={setSeleccionados}
            obligatorio={accion === "iniciar" ? usuarioId : undefined}
            excluir={
              accion === "participantes"
                ? data.participantes
                    .filter((p) => p.activo)
                    .map((p) => p.usuario_id)
                : []
            }
            disabled={ocupado}
          />
        )}
        {accion === "incorporarme" && (
          <p className="text-sm">
            El turno fue iniciado por {data.turno?.iniciado_por_nombre} a las{" "}
            {data.turno && hora(data.turno.inicio_real)}. Actualmente participan{" "}
            {data.participantes.filter((p) => p.activo).length} operadores.
          </p>
        )}
        {accion === "salir" && (
          <p className="text-sm">
            Se registrará tu salida individual. El turno continuará para los
            demás participantes.
          </p>
        )}
        <DialogFooter>
          <Button variant="outline" disabled={ocupado} onClick={cerrar}>
            Cancelar
          </Button>
          <Button
            disabled={
              ocupado || (accion === "participantes" && !seleccionados.length)
            }
            onClick={() => confirmar(seleccionados)}
          >
            {ocupado && <CircleNotch className="animate-spin" />}{" "}
            {accion === "iniciar" ? "Confirmar apertura" : titulos[accion]}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
