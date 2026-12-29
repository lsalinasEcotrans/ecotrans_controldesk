"use client"
import { useState, type FormEvent } from "react"
import {
  CircleNotch,
  FloppyDisk,
  Note,
  ChatCircle,
  Info,
  Warning,
  WarningCircle,
  LinkSimple,
  CaretDown,
} from "@phosphor-icons/react"
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetDescription,
  SheetFooter,
} from "@/components/ui/sheet"
import { Button } from "@/components/ui/button"
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group"
import { Badge } from "@/components/ui/badge"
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
  const {
    data: categorias,
    error,
    isLoading: cargandoCategorias,
  } = useCategorias()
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
  const categoriaSeleccionada = categorias?.find(
    (c) => String(c.id) === categoria
  )
  const opcionesTipo = [
    {
      value: "INFORMATIVA",
      titulo: "Informativa",
      descripcion: "Deja constancia de lo ocurrido.",
      icono: Info,
    },
    {
      value: "SEGUIMIENTO",
      titulo: "Requiere seguimiento",
      descripcion: "Queda pendiente hasta que se resuelva.",
      icono: ChatCircle,
    },
  ] as const
  const opcionesPrioridad = [
    {
      value: "NORMAL",
      descripcion: "Gestión habitual",
      icono: Info,
      color: "text-muted-foreground",
      seleccion: "border-primary bg-primary/5",
    },
    {
      value: "ALTA",
      descripcion: "Requiere atención",
      icono: Warning,
      color: "text-amber-600 dark:text-amber-400",
      seleccion: "border-amber-500/60 bg-amber-500/10",
    },
    {
      value: "CRITICA",
      descripcion: "Atención inmediata",
      icono: WarningCircle,
      color: "text-red-600 dark:text-red-400",
      seleccion: "border-red-500/60 bg-red-500/10",
    },
  ] as const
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
      <SheetContent
        className="gap-0 data-[side=right]:w-full data-[side=right]:sm:max-w-2xl"
        showCloseButton={!guardando}
      >
        <SheetHeader className="border-b px-4 py-5 pr-12 sm:px-6">
          <div className="flex items-start gap-3">
            <div className="grid size-11 shrink-0 place-items-center rounded-xl bg-primary/10 text-primary">
              <Note className="size-6" />
            </div>
            <div className="space-y-1">
              <SheetTitle className="text-xl font-semibold">
                Nueva novedad
              </SheetTitle>
              <SheetDescription>
                Registra lo ocurrido durante tu turno.
              </SheetDescription>
              <Badge variant="outline" className="mt-1">
                Turno {turno.nombre.toLowerCase()} ·{" "}
                {dia(turno.fecha_operacional)}
              </Badge>
            </div>
          </div>
        </SheetHeader>
        <form onSubmit={guardar} className="flex min-h-0 flex-1 flex-col">
          <div className="min-h-0 flex-1 space-y-4 overflow-y-auto px-4 py-5 sm:px-6">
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
            <section
              aria-labelledby="novedad-informacion"
              className="space-y-4 rounded-xl border bg-card p-4"
            >
              <div>
                <h3
                  id="novedad-informacion"
                  className="flex items-center gap-2 font-semibold"
                >
                  <Note className="text-muted-foreground" /> ¿Qué ocurrió?
                </h3>
                <p className="mt-1 text-xs text-muted-foreground">
                  Completa los campos marcados con *.
                </p>
              </div>
              <div className="space-y-2">
                <Label>Categoría *</Label>
                <Select
                  value={categoria || null}
                  onValueChange={(v) => setCategoria(v ?? "")}
                  disabled={guardando}
                >
                  <SelectTrigger className="w-full" aria-label="Categoría">
                    <SelectValue
                      placeholder={
                        cargandoCategorias
                          ? "Cargando categorías…"
                          : "Selecciona una categoría"
                      }
                    >
                      {categoriaSeleccionada?.nombre}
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
                {categoriaSeleccionada?.descripcion && (
                  <p className="text-xs text-muted-foreground">
                    {categoriaSeleccionada.descripcion}
                  </p>
                )}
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
                  placeholder="¿Qué pasó? ¿Qué acciones se realizaron? ¿Qué debe saber el equipo?"
                />
              </div>
            </section>
            <section
              aria-labelledby="novedad-gestion"
              className="space-y-5 rounded-xl border bg-card p-4"
            >
              <div>
                <h3
                  id="novedad-gestion"
                  className="flex items-center gap-2 font-semibold"
                >
                  <ChatCircle className="text-muted-foreground" /> ¿Qué debemos
                  hacer con la novedad?
                </h3>
                <p className="mt-1 text-xs text-muted-foreground">
                  Indica si requiere una acción posterior y su urgencia.
                </p>
              </div>
              <div className="space-y-2">
                <Label id="tipo-novedad-label">Tipo de novedad</Label>
                <RadioGroup
                  aria-labelledby="tipo-novedad-label"
                  value={tipo}
                  onValueChange={(v) => setTipo((v as Tipo) ?? "INFORMATIVA")}
                  disabled={guardando}
                  className="grid gap-2 sm:grid-cols-2"
                >
                  {opcionesTipo.map(
                    ({ value, titulo, descripcion, icono: Icono }) => (
                      <label
                        key={value}
                        className={`flex cursor-pointer items-start gap-3 rounded-lg border p-3 transition-colors has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-ring ${tipo === value ? "border-primary bg-primary/5" : "hover:bg-muted/40"} ${guardando ? "cursor-not-allowed opacity-60" : ""}`}
                      >
                        <Icono className="mt-0.5 size-5 shrink-0 text-muted-foreground" />
                        <span className="min-w-0 flex-1">
                          <span className="block font-medium">{titulo}</span>
                          <span className="mt-1 block text-xs text-muted-foreground">
                            {descripcion}
                          </span>
                        </span>
                        <RadioGroupItem value={value} className="mt-1" />
                      </label>
                    )
                  )}
                </RadioGroup>
              </div>
              <div className="space-y-2">
                <Label id="prioridad-novedad-label">Prioridad</Label>
                <RadioGroup
                  aria-labelledby="prioridad-novedad-label"
                  value={prioridad}
                  onValueChange={(v) =>
                    setPrioridad((v as Prioridad) ?? "NORMAL")
                  }
                  disabled={guardando}
                  className="grid gap-2 sm:grid-cols-3"
                >
                  {opcionesPrioridad.map(
                    ({
                      value,
                      descripcion,
                      icono: Icono,
                      color,
                      seleccion,
                    }) => (
                      <label
                        key={value}
                        className={`flex cursor-pointer items-start gap-2 rounded-lg border p-3 transition-colors has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-ring ${prioridad === value ? seleccion : "hover:bg-muted/40"} ${guardando ? "cursor-not-allowed opacity-60" : ""}`}
                      >
                        <Icono className={`mt-0.5 size-4 shrink-0 ${color}`} />
                        <span className="min-w-0 flex-1">
                          <span className={`block font-medium ${color}`}>
                            {PRIORIDADES[value]}
                          </span>
                          <span className="mt-1 block text-xs text-muted-foreground">
                            {descripcion}
                          </span>
                        </span>
                        <RadioGroupItem value={value} className="mt-1" />
                      </label>
                    )
                  )}
                </RadioGroup>
                {bloqueada && (
                  <p
                    role="status"
                    className="text-xs text-amber-600 dark:text-amber-400"
                  >
                    Mientras tengas lecturas pendientes, solo podrás registrar
                    novedades críticas.
                  </p>
                )}
              </div>
            </section>
            <details className="group rounded-xl border bg-card p-4">
              <summary className="flex cursor-pointer list-none items-start gap-3 [&::-webkit-details-marker]:hidden">
                <LinkSimple className="mt-0.5 size-5 shrink-0 text-muted-foreground" />
                <span className="min-w-0 flex-1">
                  <span className="flex flex-wrap items-center gap-2 font-medium">
                    Datos del servicio{" "}
                    <Badge variant="secondary">Opcional</Badge>
                  </span>
                  <span className="mt-1 block text-xs text-muted-foreground">
                    Agrega un convenio, móvil, conductor o reserva si
                    corresponde.
                  </span>
                </span>
                <CaretDown className="mt-1 size-4 shrink-0 text-muted-foreground transition-transform group-open:rotate-180" />
              </summary>
              <div className="mt-4 space-y-4 border-t pt-4">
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
            </details>
          </div>
          <SheetFooter className="flex-wrap items-center justify-between gap-3 border-t bg-popover sm:flex-row sm:px-6">
            <p className="text-xs text-muted-foreground" role="status">
              {guardando
                ? "Registrando novedad…"
                : tipo === "SEGUIMIENTO"
                  ? "Se registrará como pendiente."
                  : "Se registrará como informativa."}
            </p>
            <div className="flex flex-wrap justify-end gap-2">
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
                {guardando ? "Guardando…" : "Registrar novedad"}
              </Button>
            </div>
          </SheetFooter>
        </form>
      </SheetContent>
    </Sheet>
  )
}
