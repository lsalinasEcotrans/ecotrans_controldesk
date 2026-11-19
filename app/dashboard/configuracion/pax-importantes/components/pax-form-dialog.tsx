// app/dashboard/configuracion/paximportantes/components/pax-form-dialog.tsx
"use client"

import { useEffect, useState } from "react"
import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover"
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from "@/components/ui/command"
import {
  CheckIcon,
  CaretUpDownIcon,
  UserIcon,
  PhoneIcon,
  BriefcaseIcon,
  BuildingsIcon,
  SpinnerGapIcon,
  CircleNotchIcon,
} from "@phosphor-icons/react"
import { notify } from "@/lib/toast"
import { paxApi } from "../services/pax-api"
import type { PaxFormData, PaxImportante } from "../types"

type Props = {
  open: boolean
  editing: PaxImportante | null
  onOpenChange: (open: boolean) => void
  onSaved: () => void
}

const EMPTY: PaxFormData = {
  nombre: "",
  telefono: "",
  cargo: "",
  empresa: "",
  empresa_codigo: "",
}

type Empresa = { id: number; displayName: string; accountCode: string }

export function PaxFormDialog({ open, editing, onOpenChange, onSaved }: Props) {
  const [form, setForm] = useState<PaxFormData>(EMPTY)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)

  // Estados para el Combobox
  const [empresas, setEmpresas] = useState<Empresa[]>([])
  const [loadingEmpresas, setLoadingEmpresas] = useState(false) // Carga inicial
  const [buscando, setBuscando] = useState(false) // 🔑 Búsqueda en curso
  const [openCombobox, setOpenCombobox] = useState(false)
  const [busquedaEmpresa, setBusquedaEmpresa] = useState("")

  useEffect(() => {
    if (!open) return
    if (editing) {
      setForm({
        nombre: editing.nombre,
        telefono: editing.telefono,
        cargo: editing.cargo ?? "",
        empresa: editing.empresa ?? "",
        empresa_codigo: editing.empresa_codigo ?? "",
      })
    } else {
      setForm(EMPTY)
    }
    setError(null)
  }, [open, editing])

  // Buscar empresas cuando se escribe en el combobox
  useEffect(() => {
    if (!openCombobox) return

    const fetchEmpresas = async () => {
      // Solo mostrar el spinner grande si es la primera carga
      if (empresas.length === 0) {
        setLoadingEmpresas(true)
      } else {
        // 🔑 Si ya hay datos, solo mostramos el spinner pequeño en el input
        setBuscando(true)
      }

      try {
        const res = await fetch(
          `/api/configuracion/empresas?q=${busquedaEmpresa}`
        )
        const data = await res.json()
        setEmpresas(data.empresas || [])
      } catch (e) {
        console.error("Error buscando empresas", e)
      } finally {
        setLoadingEmpresas(false)
        setBuscando(false) // 🔑 Apagamos el spinner de búsqueda
      }
    }

    const debounce = setTimeout(fetchEmpresas, 300)
    return () => clearTimeout(debounce)
  }, [busquedaEmpresa, openCombobox])

  const guardar = async () => {
    setSaving(true)
    setError(null)
    try {
      if (editing) {
        await paxApi.actualizar(editing.id, form)
        notify.success(
          "Pasajero actualizado",
          `${form.nombre} se actualizó correctamente`
        )
      } else {
        await paxApi.crear(form)
        notify.success(
          "Pasajero creado",
          `${form.nombre} se creó correctamente`
        )
      }
      onOpenChange(false)
      onSaved()
    } catch (e: any) {
      const msg = e.message || "Error inesperado"
      setError(msg)
      notify.error(editing ? "No se pudo actualizar" : "No se pudo crear", msg)
    } finally {
      setSaving(false)
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-xl">
        <DialogHeader>
          <DialogTitle className="text-xl">
            {editing ? "Editar pasajero" : "Nuevo pasajero"}
          </DialogTitle>
          <DialogDescription>
            {editing
              ? "Modifica los datos del pasajero importante"
              : "Registra un nuevo pasajero importante en el directorio"}
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-5 py-2">
          {/* Empresa (Combobox) */}
          <div className="space-y-2">
            <Label className="flex items-center gap-2 text-sm font-medium">
              <BuildingsIcon className="size-4 text-muted-foreground" />
              Empresa
            </Label>
            <Popover open={openCombobox} onOpenChange={setOpenCombobox}>
              <PopoverTrigger
                render={
                  <Button
                    variant="outline"
                    role="combobox"
                    aria-expanded={openCombobox}
                    className="h-auto min-h-10 w-full justify-between py-2 font-normal"
                  />
                }
              >
                {form.empresa ? (
                  <div className="flex flex-col items-start text-left">
                    <span className="font-medium">{form.empresa}</span>
                    <span className="text-xs text-muted-foreground">
                      {form.empresa_codigo}
                    </span>
                  </div>
                ) : (
                  <span className="text-muted-foreground">
                    Buscar empresa...
                  </span>
                )}
                <CaretUpDownIcon className="ml-2 size-4 shrink-0 opacity-50" />
              </PopoverTrigger>

              <PopoverContent
                className="w-[--radix-popover-trigger-width] p-0"
                align="start"
                sideOffset={4}
              >
                <Command shouldFilter={false}>
                  <div className="relative">
                    <CommandInput
                      placeholder="Buscar por nombre o código..."
                      value={busquedaEmpresa}
                      onValueChange={setBusquedaEmpresa}
                      className="pr-10"
                    />
                    {buscando && (
                      <div className="pointer-events-none absolute top-1/2 right-3 -translate-y-1/2">
                        <SpinnerGapIcon className="size-4 animate-spin text-muted-foreground" />
                      </div>
                    )}
                  </div>

                  <CommandList className="max-h-75">
                    {loadingEmpresas && empresas.length === 0 && (
                      <div
                        role="status"
                        aria-live="polite"
                        className="flex min-h-20.5 flex-col items-center justify-center gap-6 rounded-lg border bg-background p-8"
                      >
                        <div className="flex h-12 w-12 items-center justify-center rounded-full bg-muted">
                          <CircleNotchIcon
                            aria-hidden="true"
                            className="h-5 w-5 animate-spin text-muted-foreground"
                          />
                        </div>

                        <div className="space-y-2 text-center">
                          <p className="text-sm font-medium text-foreground">
                            Cargando desde Autocab...
                          </p>

                          <p className="text-xs text-muted-foreground">
                            Estamos preparando la información...
                          </p>
                        </div>
                      </div>
                    )}
                    {!loadingEmpresas && empresas.length === 0 && (
                      <CommandEmpty>No se encontraron empresas.</CommandEmpty>
                    )}
                    <CommandGroup>
                      {empresas.map((emp) => (
                        <CommandItem
                          key={emp.id}
                          value={emp.displayName}
                          onSelect={() => {
                            setForm({
                              ...form,
                              empresa: emp.displayName,
                              empresa_codigo: emp.accountCode,
                            })
                            setOpenCombobox(false)
                          }}
                          className="flex items-center justify-between gap-2 py-2.5"
                        >
                          <div className="flex flex-col">
                            <span className="font-medium">
                              {emp.displayName}
                            </span>
                            <span className="text-xs text-muted-foreground">
                              {emp.accountCode}
                            </span>
                          </div>
                          <CheckIcon
                            className={`size-4 text-primary ${
                              form.empresa_codigo === emp.accountCode
                                ? "opacity-100"
                                : "opacity-0"
                            }`}
                          />
                        </CommandItem>
                      ))}
                    </CommandGroup>
                  </CommandList>
                </Command>
              </PopoverContent>
            </Popover>
          </div>

          {/* Nombre completo */}
          <div className="space-y-2">
            <Label
              htmlFor="nombre"
              className="flex items-center gap-2 text-sm font-medium"
            >
              <UserIcon className="size-4 text-muted-foreground" />
              Nombre completo <span className="text-destructive">*</span>
            </Label>
            <Input
              id="nombre"
              value={form.nombre}
              onChange={(e) => setForm({ ...form, nombre: e.target.value })}
              placeholder="Ej: Juan Pérez"
            />
          </div>

          {/* Fila: Teléfono + Cargo */}
          <div className="grid grid-cols-1 gap-5 md:grid-cols-3">
            {/* Teléfono (1/3 del ancho) */}
            <div className="space-y-2 md:col-span-1">
              <Label
                htmlFor="telefono"
                className="flex items-center gap-2 text-sm font-medium"
              >
                <PhoneIcon className="size-4 text-muted-foreground" />
                Teléfono <span className="text-destructive">*</span>
              </Label>
              <Input
                id="telefono"
                value={form.telefono}
                onChange={(e) => setForm({ ...form, telefono: e.target.value })}
                placeholder="Ej: 912345678"
              />
            </div>

            {/* Cargo (2/3 del ancho) */}
            <div className="space-y-2 md:col-span-2">
              <Label
                htmlFor="cargo"
                className="flex items-center gap-2 text-sm font-medium"
              >
                <BriefcaseIcon className="size-4 text-muted-foreground" />
                Cargo
              </Label>
              <Input
                id="cargo"
                value={form.cargo}
                onChange={(e) => setForm({ ...form, cargo: e.target.value })}
                placeholder="Ej: Gerente General"
              />
            </div>
          </div>
        </div>

        {error && (
          <div className="rounded-md border border-destructive/50 bg-destructive/10 p-3 text-sm text-destructive">
            {error}
          </div>
        )}

        <DialogFooter className="gap-2">
          <Button
            variant="outline"
            onClick={() => onOpenChange(false)}
            disabled={saving}
          >
            Cancelar
          </Button>
          <Button onClick={guardar} disabled={saving}>
            {saving ? (
              <>
                <SpinnerGapIcon className="mr-2 size-4 animate-spin" />
                Guardando...
              </>
            ) : (
              "Guardar"
            )}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
