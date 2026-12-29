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
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { useOperadores } from "../hooks/use-turno-actual"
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
  confirmar: (ids: number[], encargadoId?: number) => Promise<void>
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
  const [encargado, setEncargado] = useState("")
  const { data: operadores, error } = useOperadores(accion === "iniciar")
  const [seleccionados, setSeleccionados] = useState(
    accion === "iniciar" ? [usuarioId] : []
  )
  const horario = data.turno ?? data.horario
  const titulos = {
    iniciar: "Iniciar turno",
    incorporarme: "Unirme al turno",
    participantes: "Agregar compañeros",
    salir: "Terminar mi participación",
  }
  return (
    <Dialog
      open
      onOpenChange={(open) => {
        if (!open && !ocupado) cerrar()
      }}
    >
      <DialogContent
        showCloseButton={!ocupado}
        className="max-h-[90dvh] overflow-y-auto sm:max-w-lg"
      >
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
            Abres el turno como <strong>{usuarioNombre}</strong>
          </div>
        )}
        {accion === "iniciar" && (
          <div className="space-y-2">
            <p className="font-medium">Encargado del turno *</p>
            <Select
              value={encargado || null}
              onValueChange={(v) => setEncargado(v ?? "")}
              disabled={ocupado}
            >
              <SelectTrigger
                className="w-full"
                aria-label="Encargado del turno"
              >
                <SelectValue placeholder="Elige al encargado">
                  {operadores?.find((o) => String(o.id) === encargado)?.nombre}
                </SelectValue>
              </SelectTrigger>
              <SelectContent>
                {operadores?.map((o) => (
                  <SelectItem key={o.id} value={String(o.id)}>
                    {o.nombre}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            {error && (
              <p role="alert" className="text-destructive">
                {error.message}
              </p>
            )}
            <p className="text-xs text-muted-foreground">
              Puedes elegir a quien llegará más tarde. Marca abajo solo a
              quienes ya están presentes.
            </p>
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
              ocupado ||
              (accion === "iniciar" && !encargado) ||
              (accion === "participantes" && !seleccionados.length)
            }
            onClick={() =>
              confirmar(
                seleccionados,
                encargado ? Number(encargado) : undefined
              )
            }
          >
            {ocupado && <CircleNotch className="animate-spin" />}{" "}
            {accion === "iniciar" ? "Confirmar apertura" : titulos[accion]}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
