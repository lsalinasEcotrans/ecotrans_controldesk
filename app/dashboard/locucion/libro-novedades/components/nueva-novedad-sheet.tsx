"use client"
import { useState, type FormEvent } from "react"
import { CircleNotch, FloppyDisk } from "@phosphor-icons/react"
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetDescription,
  SheetFooter,
} from "@/components/ui/sheet"
import { Button } from "@/components/ui/button"
import { Label } from "@/components/ui/label"
import { Input } from "@/components/ui/input"
import { Textarea } from "@/components/ui/textarea"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { notify } from "@/lib/toast"
import { useUser } from "@/components/user-provider"
import { useCategorias } from "../hooks/use-novedades"
import { consultarTurnos, TURNOS_API } from "../services/turnos-api"
import {
  PRIORIDADES,
  type CatalogoItem,
  type Prioridad,
  type Tipo,
} from "../novedades-types"
import { dia, type Turno } from "../turnos-types"
import NovedadCatalogo from "./novedad-catalogo"

export default function NuevaNovedadSheet({
  turno,
  vigente,
  recepcionPendiente,
  cerrar,
  onSaved,
}: {
  turno: Turno
  vigente: boolean
  recepcionPendiente: boolean
  cerrar: () => void
  onSaved: () => Promise<unknown>
}) {
  const { user, hasPermiso } = useUser()
  const { data: categorias, error } = useCategorias()
  const [categoria, setCategoria] = useState("")
  const [tipo, setTipo] = useState<Tipo>(
    recepcionPendiente ? "SEGUIMIENTO" : "INFORMATIVA"
  )
  const [prioridad, setPrioridad] = useState<Prioridad>(
    recepcionPendiente ? "CRITICA" : "NORMAL"
  )
  const [convenio, setConvenio] = useState<CatalogoItem[]>([])
  const [conductor, setConductor] = useState<CatalogoItem[]>([])
  const [moviles, setMoviles] = useState<CatalogoItem[]>([])
  const [guardando, setGuardando] = useState(false)
  const [solicitudId] = useState(() => crypto.randomUUID())
  const puedeEjecutar = hasPermiso("locucion.libro-novedades", "EJECUTAR")
  const puedeConsultar = puedeEjecutar && user?.api_externa === true
  const bloqueada = recepcionPendiente && prioridad !== "CRITICA"
  async function guardar(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!puedeEjecutar || guardando || !categoria || !vigente || bloqueada)
      return
    const form = new FormData(event.currentTarget)
    const asunto = String(form.get("asunto") ?? "").trim()
    const descripcion = String(form.get("descripcion") ?? "").trim()
    if (!asunto || !descripcion) {
      notify.error("Completa el asunto y la descripción")
      return
    }
    setGuardando(true)
    try {
      const resultado = await consultarTurnos<{ existente?: boolean }>(
        `${TURNOS_API}/${turno.id}/novedades`,
        {
          solicitud_id: solicitudId,
          categoria_id: Number(categoria),
          asunto,
          descripcion,
          tipo,
          prioridad,
          convenio_id: convenio[0]?.id ?? null,
          conductor_id: conductor[0]?.id ?? null,
          reserva_autocab: String(form.get("reserva") ?? "").trim() || null,
          moviles: moviles.map((m) => m.id),
        }
      )
      notify.success(
        resultado.existente
          ? "La novedad ya estaba registrada"
          : "Novedad registrada"
      )
      cerrar()
      await Promise.allSettled([onSaved()])
    } catch (e) {
      notify.error(
        e instanceof Error ? e.message : "No se pudo registrar la novedad"
      )
    } finally {
      setGuardando(false)
    }
  }
  return (
    <Sheet
      open
      onOpenChange={(open) => {
        if (!open && !guardando) cerrar()
      }}
    >
      <SheetContent className="w-full sm:max-w-xl" showCloseButton={!guardando}>
        <SheetHeader>
          <SheetTitle>Nueva novedad</SheetTitle>
          <SheetDescription>
            Turno {turno.nombre.toLowerCase()} · {dia(turno.fecha_operacional)}
          </SheetDescription>
        </SheetHeader>
        <form onSubmit={guardar} className="flex min-h-0 flex-1 flex-col">
          <div className="space-y-4 overflow-y-auto px-4 pb-4">
            {recepcionPendiente && (
              <p
                role="status"
                className="rounded-lg border border-amber-500/30 bg-amber-500/10 p-3 text-sm"
              >
                Tienes lecturas pendientes. Por ahora puedes registrar novedades
                de prioridad crítica.
              </p>
            )}
            {!vigente && (
              <p
                role="alert"
                className="rounded-lg border border-amber-500/30 bg-amber-500/10 p-3 text-sm"
              >
                El turno cambió o dejó de estar disponible. Conserva tu
                información antes de cerrar el formulario.
              </p>
            )}
            <div className="space-y-2">
              <Label>Categoría *</Label>
              <Select
                value={categoria || null}
                onValueChange={(v) => setCategoria(v ?? "")}
                disabled={guardando}
              >
                <SelectTrigger className="w-full" aria-label="Categoría">
                  <SelectValue placeholder="Seleccionar categoría">
                    {
                      categorias?.find((c) => String(c.id) === categoria)
                        ?.nombre
                    }
                  </SelectValue>
                </SelectTrigger>
                <SelectContent>
                  {categorias?.map((c) => (
                    <SelectItem key={c.id} value={String(c.id)}>
                      {c.nombre}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              {error && (
                <p className="text-xs text-destructive">
                  No se pudieron cargar las categorías.
                </p>
              )}
            </div>
            <div className="space-y-2">
              <Label htmlFor="asunto">Asunto *</Label>
              <Input
                id="asunto"
                name="asunto"
                required
                maxLength={160}
                disabled={guardando}
                placeholder="Ej. Conductor no disponible"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="descripcion">Descripción *</Label>
              <Textarea
                id="descripcion"
                name="descripcion"
                required
                maxLength={10000}
                rows={6}
                disabled={guardando}
                placeholder="Describe lo ocurrido y la información relevante para la operación."
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-2">
                <Label>Tipo de novedad</Label>
                <Select
                  value={tipo}
                  onValueChange={(v) => setTipo((v as Tipo) ?? "INFORMATIVA")}
                  disabled={guardando}
                >
                  <SelectTrigger className="w-full" aria-label="Tipo">
                    <SelectValue>
                      {tipo === "INFORMATIVA"
                        ? "Informativa"
                        : "Requiere seguimiento"}
                    </SelectValue>
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="INFORMATIVA">Informativa</SelectItem>
                    <SelectItem value="SEGUIMIENTO">
                      Requiere seguimiento
                    </SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label>Prioridad</Label>
                <Select
                  value={prioridad}
                  onValueChange={(v) =>
                    setPrioridad((v as Prioridad) ?? "NORMAL")
                  }
                  disabled={guardando}
                >
                  <SelectTrigger className="w-full" aria-label="Prioridad">
                    <SelectValue>{PRIORIDADES[prioridad]}</SelectValue>
                  </SelectTrigger>
                  <SelectContent>
                    {Object.entries(PRIORIDADES).map(([k, v]) => (
                      <SelectItem key={k} value={k}>
                        {v}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>
            <div className="space-y-3 border-t pt-4">
              <p className="text-sm font-medium">
                Información asociada (opcional)
              </p>
              <div className="space-y-2">
                <Label>Convenio</Label>
                <NovedadCatalogo
                  recurso="convenios"
                  seleccion={convenio}
                  onChange={setConvenio}
                  disabled={guardando}
                  puedeConsultar={puedeConsultar}
                />
              </div>
              <div className="space-y-2">
                <Label>Móviles</Label>
                <NovedadCatalogo
                  recurso="moviles"
                  multiple
                  seleccion={moviles}
                  onChange={setMoviles}
                  disabled={guardando}
                  puedeConsultar={puedeConsultar}
                />
              </div>
              <div className="space-y-2">
                <Label>Conductor</Label>
                <NovedadCatalogo
                  recurso="conductores"
                  seleccion={conductor}
                  onChange={setConductor}
                  disabled={guardando}
                  puedeConsultar={puedeConsultar}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="reserva">Número de reserva Autocab</Label>
                <Input
                  id="reserva"
                  name="reserva"
                  maxLength={100}
                  placeholder="ID de reserva"
                  disabled={guardando}
                />
              </div>
            </div>
          </div>
          <SheetFooter className="flex-row justify-end border-t">
            <Button
              type="button"
              variant="outline"
              disabled={guardando}
              onClick={cerrar}
            >
              Cancelar
            </Button>
            <Button
              type="submit"
              disabled={
                guardando ||
                !categoria ||
                !puedeEjecutar ||
                !vigente ||
                bloqueada
              }
            >
              {guardando ? (
                <CircleNotch className="animate-spin" />
              ) : (
                <FloppyDisk />
              )}{" "}
              Registrar novedad
            </Button>
          </SheetFooter>
        </form>
      </SheetContent>
    </Sheet>
  )
}
