"use client"
import { useState, type FormEvent } from "react"
import { CircleNotch } from "@phosphor-icons/react"
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@/components/ui/dialog"
import { Button } from "@/components/ui/button"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import {
  Select,
  SelectTrigger,
  SelectValue,
  SelectContent,
  SelectItem,
} from "@/components/ui/select"
import { notify } from "@/lib/toast"
import { useUser } from "@/components/user-provider"
import { ESTADOS, type EstadoNovedad, type Novedad } from "../novedades-types"
import { consultarTurnos } from "../services/turnos-api"
import { LOCUCION_API } from "../hooks/use-novedades"
import { actualizarRecepcion } from "../hooks/use-recepcion"

export default function SeguimientoDialog({
  novedad,
  turnoId,
  vigente,
  recepcionPendiente,
  cerrar,
  onSaved,
}: {
  novedad: Novedad
  turnoId: number
  vigente: boolean
  recepcionPendiente: boolean
  cerrar: () => void
  onSaved: () => Promise<unknown>
}) {
  const { hasPermiso } = useUser()
  const [estado, setEstado] = useState(novedad.estado)
  const [texto, setTexto] = useState("")
  const [guardando, setGuardando] = useState(false)
  const [conflicto, setConflicto] = useState(false)
  const supervisor = hasPermiso("locucion.control-recepcion", "EJECUTAR")
  const puedeEjecutar = hasPermiso("locucion.libro-novedades", "EJECUTAR")
  const bloqueado = recepcionPendiente && novedad.prioridad !== "CRITICA"
  async function guardar(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (
      !texto.trim() ||
      guardando ||
      conflicto ||
      !puedeEjecutar ||
      !vigente ||
      bloqueado
    )
      return
    setGuardando(true)
    try {
      await consultarTurnos(
        `${LOCUCION_API}/novedades/${novedad.id}/seguimientos`,
        {
          turno_id: turnoId,
          version: novedad.version,
          descripcion: texto.trim(),
          estado,
        }
      )
      notify.success("Seguimiento registrado")
      cerrar()
      await Promise.allSettled([onSaved(), actualizarRecepcion(turnoId)])
    } catch (e) {
      if (e instanceof Error && "status" in e && e.status === 409) {
        setConflicto(true)
        await Promise.allSettled([onSaved(), actualizarRecepcion(turnoId)])
      }
      notify.error(
        e instanceof Error ? e.message : "No se pudo registrar el seguimiento"
      )
    } finally {
      setGuardando(false)
    }
  }
  return (
    <Dialog
      open
      onOpenChange={(open) => {
        if (!open && !guardando) cerrar()
      }}
    >
      <DialogContent showCloseButton={!guardando}>
        <DialogHeader>
          <DialogTitle>Agregar seguimiento</DialogTitle>
          <DialogDescription>{novedad.asunto}</DialogDescription>
        </DialogHeader>
        <form onSubmit={guardar} className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="seguimiento">Información de seguimiento *</Label>
            <Textarea
              id="seguimiento"
              value={texto}
              onChange={(e) => setTexto(e.target.value)}
              maxLength={10000}
              required
              rows={5}
              disabled={guardando}
              placeholder="Describe las gestiones realizadas o la resolución."
            />
          </div>
          {novedad.tipo === "SEGUIMIENTO" && (
            <div className="space-y-2">
              <Label>Estado</Label>
              <Select
                value={estado}
                disabled={
                  guardando || (novedad.estado === "RESUELTA" && !supervisor)
                }
                onValueChange={(v) =>
                  setEstado((v as EstadoNovedad) ?? novedad.estado)
                }
              >
                <SelectTrigger className="w-full" aria-label="Estado">
                  <SelectValue>{estado && ESTADOS[estado]}</SelectValue>
                </SelectTrigger>
                <SelectContent>
                  {Object.entries(ESTADOS).map(([k, v]) => (
                    <SelectItem key={k} value={k}>
                      {v}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          )}
          {bloqueado && (
            <p role="alert" className="text-sm text-amber-600">
              Confirma las novedades recibidas antes de guardar este
              seguimiento.
            </p>
          )}
          {(conflicto || !vigente) && (
            <p role="alert" className="text-sm text-amber-600">
              La novedad o el turno cambió. Conserva tu comentario antes de
              cerrar y revisa la información actualizada.
            </p>
          )}
          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              disabled={guardando}
              onClick={cerrar}
            >
              Cerrar
            </Button>
            <Button
              type="submit"
              disabled={
                !texto.trim() ||
                guardando ||
                conflicto ||
                !puedeEjecutar ||
                !vigente ||
                bloqueado
              }
            >
              {guardando && <CircleNotch className="animate-spin" />} Guardar
              seguimiento
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
