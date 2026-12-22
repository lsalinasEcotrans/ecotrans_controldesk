"use client"
import { useState, type FormEvent } from "react"
import useSWR from "swr"
import { Plus, PencilSimple, CircleNotch } from "@phosphor-icons/react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Badge } from "@/components/ui/badge"
import { Switch } from "@/components/ui/switch"
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@/components/ui/dialog"
import {
  Select,
  SelectTrigger,
  SelectValue,
  SelectContent,
  SelectItem,
} from "@/components/ui/select"
import {
  ContextMenu,
  ContextMenuTrigger,
  ContextMenuContent,
  ContextMenuItem,
} from "@/components/ui/context-menu"
import { ChildrenLoader } from "@/components/children-loader"
import { useUser } from "@/components/user-provider"
import { notify } from "@/lib/toast"
import type { Categoria } from "../../locucion/libro-novedades/novedades-types"
import { IconoCategoria } from "../../locucion/libro-novedades/components/novedad-card"

const URL = "/api/configuracion/categorias-novedades"
const ICONOS = {
  Car: "Móvil",
  User: "Persona",
  Buildings: "Convenio",
  MapPin: "Ubicación",
  Calendar: "Calendario",
  WarningCircle: "Incidente",
  Desktop: "Sistemas",
  ListChecks: "Instrucciones",
  Note: "Nota",
}
const nueva: Categoria = {
  id: 0,
  nombre: "",
  descripcion: "",
  icono: "Note",
  orden: 100,
  activo: true,
}

async function consultar(
  url: string,
  payload?: Omit<Categoria, "id">,
  editar = false
) {
  const r = await fetch(
    url,
    payload
      ? {
          method: editar ? "PATCH" : "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
          cache: "no-store",
        }
      : { cache: "no-store" }
  )
  const data = await r.json()
  if (!r.ok)
    throw new Error(
      r.status >= 500
        ? "No se pudo consultar el catálogo"
        : typeof data.detail === "string"
          ? data.detail
          : "Revisa los campos de la categoría"
    )
  return data
}

export default function Page() {
  const { hasPermiso } = useUser()
  const puedeEjecutar = hasPermiso(
    "configuracion.categorias-novedades",
    "EJECUTAR"
  )
  const { data, error, isLoading, mutate } = useSWR<Categoria[]>(URL, consultar)
  const [busqueda, setBusqueda] = useState("")
  const [form, setForm] = useState<Categoria | null>(null)
  const [guardando, setGuardando] = useState(false)
  async function guardar(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    if (!form || !puedeEjecutar || guardando) return
    setGuardando(true)
    try {
      const { id, nombre, descripcion, icono, orden, activo } = form
      await consultar(
        URL + (id ? "?id=" + id : ""),
        {
          nombre: nombre.trim(),
          descripcion: descripcion.trim(),
          icono,
          orden,
          activo: !!activo,
        },
        !!id
      )
      setForm(null)
      notify.success("Categoría guardada")
      await Promise.allSettled([mutate()])
    } catch (e) {
      notify.error(e instanceof Error ? e.message : "No se pudo guardar")
    } finally {
      setGuardando(false)
    }
  }
  const visibles =
    data?.filter((c) =>
      [c.nombre, c.descripcion].some((v) =>
        v.toLowerCase().includes(busqueda.toLowerCase())
      )
    ) ?? []
  return (
    <main className="space-y-5 p-4 sm:p-6">
      <header className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold">Categorías de novedades</h1>
          <p className="text-sm text-muted-foreground">
            Clasificación del Libro de novedades de Locución.
          </p>
        </div>
        {puedeEjecutar && (
          <Button onClick={() => setForm({ ...nueva })}>
            <Plus /> Nueva categoría
          </Button>
        )}
      </header>
      <Input
        value={busqueda}
        onChange={(e) => setBusqueda(e.target.value)}
        placeholder="Buscar categoría…"
        aria-label="Buscar categoría"
        className="max-w-sm"
      />
      {isLoading ? (
        <ChildrenLoader title="categorías de novedades" />
      ) : error ? (
        <p role="alert" className="rounded-lg border p-4">
          {error.message}{" "}
          <Button onClick={() => mutate()} variant="outline">
            Reintentar
          </Button>
        </p>
      ) : (
        <div className="overflow-x-auto rounded-xl border bg-card">
          <table className="w-full text-left text-sm">
            <thead className="border-b bg-muted/20 text-muted-foreground">
              <tr>
                <th className="p-3">Categoría</th>
                <th className="p-3">Descripción</th>
                <th className="p-3 text-center">Orden</th>
                <th className="p-3">Estado</th>
              </tr>
            </thead>
            <tbody>
              {visibles.map((c) => (
                <ContextMenu key={c.id}>
                  <ContextMenuTrigger
                    render={<tr />}
                    className="border-b last:border-0 hover:bg-muted/30"
                  >
                    <td className="p-3 font-medium">
                      <div className="flex items-center gap-2">
                        <IconoCategoria icono={c.icono} />
                        {c.nombre}
                      </div>
                    </td>
                    <td className="p-3 text-muted-foreground">
                      {c.descripcion}
                    </td>
                    <td className="p-3 text-center">{c.orden}</td>
                    <td className="p-3">
                      <Badge
                        variant="outline"
                        className={
                          c.activo
                            ? "text-emerald-600 dark:text-emerald-400"
                            : ""
                        }
                      >
                        {c.activo ? "Activa" : "Inactiva"}
                      </Badge>
                    </td>
                  </ContextMenuTrigger>
                  {puedeEjecutar && (
                    <ContextMenuContent>
                      <ContextMenuItem onClick={() => setForm({ ...c })}>
                        <PencilSimple /> Editar categoría
                      </ContextMenuItem>
                    </ContextMenuContent>
                  )}
                </ContextMenu>
              ))}
            </tbody>
          </table>
          {!visibles.length && (
            <p className="p-6 text-center text-sm text-muted-foreground">
              No hay categorías para mostrar.
            </p>
          )}
        </div>
      )}
      {form && (
        <Dialog
          open
          onOpenChange={(open) => {
            if (!open && !guardando) setForm(null)
          }}
        >
          <DialogContent showCloseButton={!guardando}>
            <DialogHeader>
              <DialogTitle>
                {form.id ? "Editar categoría" : "Nueva categoría"}
              </DialogTitle>
              <DialogDescription>
                Define la clasificación y visibilidad de la categoría.
              </DialogDescription>
            </DialogHeader>
            <form className="space-y-4" onSubmit={guardar}>
              <div className="space-y-1">
                <Label htmlFor="nombre">Nombre *</Label>
                <Input
                  id="nombre"
                  required
                  maxLength={100}
                  value={form.nombre}
                  onChange={(e) => setForm({ ...form, nombre: e.target.value })}
                  disabled={guardando}
                />
              </div>
              <div className="space-y-1">
                <Label htmlFor="descripcion">Descripción</Label>
                <Input
                  id="descripcion"
                  maxLength={255}
                  value={form.descripcion}
                  onChange={(e) =>
                    setForm({ ...form, descripcion: e.target.value })
                  }
                  disabled={guardando}
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1">
                  <Label>Icono</Label>
                  <Select
                    value={form.icono}
                    onValueChange={(v) =>
                      setForm({ ...form, icono: v ?? "Note" })
                    }
                    disabled={guardando}
                  >
                    <SelectTrigger className="w-full" aria-label="Icono">
                      <SelectValue>
                        {ICONOS[form.icono as keyof typeof ICONOS]}
                      </SelectValue>
                    </SelectTrigger>
                    <SelectContent>
                      {Object.entries(ICONOS).map(([k, v]) => (
                        <SelectItem key={k} value={k}>
                          <IconoCategoria icono={k} /> {v}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-1">
                  <Label htmlFor="orden">Orden</Label>
                  <Input
                    id="orden"
                    type="number"
                    min={0}
                    max={100000}
                    value={form.orden}
                    onChange={(e) =>
                      setForm({ ...form, orden: Number(e.target.value) })
                    }
                    disabled={guardando}
                    required
                  />
                </div>
              </div>
              <div className="flex items-center gap-2">
                <Switch
                  checked={!!form.activo}
                  onCheckedChange={(v) => setForm({ ...form, activo: v })}
                  disabled={guardando}
                />
                <Label>Activa</Label>
              </div>
              <DialogFooter>
                <Button
                  type="button"
                  variant="outline"
                  disabled={guardando}
                  onClick={() => setForm(null)}
                >
                  Cancelar
                </Button>
                <Button
                  type="submit"
                  disabled={guardando || !form.nombre.trim()}
                >
                  {guardando && <CircleNotch className="animate-spin" />}{" "}
                  Guardar
                </Button>
              </DialogFooter>
            </form>
          </DialogContent>
        </Dialog>
      )}
    </main>
  )
}
