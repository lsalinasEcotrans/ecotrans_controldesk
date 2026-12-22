"use client"

import * as React from "react"
import { useRouter } from "next/navigation"
import { useSWRConfig } from "swr"
import {
  FloppyDisk,
  CheckCircle,
  XCircle,
  Folder,
  Calendar,
  Clock,
  MapPin,
  User,
  UserCircle,
  IdentificationCard,
  Phone,
  CurrencyDollar,
  Hash,
  FileText,
  Note,
  ChatCircle,
  PencilSimple,
  Plus,
  Copy,
  ArrowRight,
  Database,
  Table as TableIcon,
} from "@phosphor-icons/react"

import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Spinner } from "@/components/ui/spinner"
import { Switch } from "@/components/ui/switch"
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import { notify } from "@/lib/toast"

import ConvenioCombobox from "./convenio-combobox"
import CapabilityCombobox from "./capability-combobox"
import type { Convenio, Capability } from "../hooks/use-catalogos"

// ─── Orígenes ───
const ORIGENES_BASE = [
  { value: "excel", label: "Excel" },
  { value: "fijo", label: "Fijo (BD)" },
]
const ORIGEN_PLANTILLA = { value: "plantilla", label: "Plantilla" }

// ─── Campos persistentes ───
type CampoPersistente = {
  key: string
  etiqueta: string
  icon: React.ReactNode
  personalizable?: boolean
  origenInicial?: "fijo"
}

const CAMPOS_PERSISTENTE: CampoPersistente[] = [
  { key: "grupo", etiqueta: "Grupo", icon: <Folder /> },
  { key: "fecha", etiqueta: "Fecha", icon: <Calendar /> },
  { key: "hora", etiqueta: "Hora", icon: <Clock /> },
  { key: "origen", etiqueta: "Origen", icon: <MapPin /> },
  { key: "destino", etiqueta: "Destino", icon: <MapPin /> },
  { key: "pasajero", etiqueta: "Pasajero", icon: <User /> },
  { key: "rut", etiqueta: "RUT", icon: <IdentificationCard /> },
  { key: "telefono", etiqueta: "Teléfono", icon: <Phone /> },
  {
    key: "solicitante",
    etiqueta: "Solicitante",
    icon: <UserCircle />,
    origenInicial: "fijo",
  },
  {
    key: "centro_costo",
    etiqueta: "Centro de costo",
    icon: <CurrencyDollar />,
    personalizable: true,
  },
  { key: "ng", etiqueta: "N.G.", icon: <Hash />, personalizable: true },
  { key: "os", etiqueta: "O.S.", icon: <Hash />, personalizable: true },
  {
    key: "motivo",
    etiqueta: "Motivo",
    icon: <FileText />,
    personalizable: true,
  },
  {
    key: "nota_central",
    etiqueta: "Nota central",
    icon: <Note />,
    personalizable: true,
  },
  {
    key: "nota_conductor",
    etiqueta: "Nota conductor",
    icon: <ChatCircle />,
    personalizable: true,
  },
]

const CAMPOS_DIRECTO = [
  { key: "grupo", etiqueta: "Grupo", icon: <Folder /> },
  { key: "fecha", etiqueta: "Fecha", icon: <Calendar /> },
  { key: "hora", etiqueta: "Hora", icon: <Clock /> },
  { key: "origen", etiqueta: "Origen", icon: <MapPin /> },
  { key: "destino", etiqueta: "Destino", icon: <MapPin /> },
  { key: "pasajero", etiqueta: "Pasajero", icon: <User /> },
  { key: "rut", etiqueta: "RUT", icon: <IdentificationCard /> },
  { key: "telefono", etiqueta: "Teléfono", icon: <Phone /> },
  { key: "solicitante", etiqueta: "Solicitante", icon: <UserCircle /> },
  {
    key: "centro_costo",
    etiqueta: "Centro de costo",
    icon: <CurrencyDollar />,
  },
  { key: "ng", etiqueta: "N.G.", icon: <Hash /> },
  { key: "os", etiqueta: "O.S.", icon: <Hash /> },
  { key: "motivo", etiqueta: "Motivo", icon: <FileText /> },
  { key: "nota_central", etiqueta: "Nota central", icon: <Note /> },
  { key: "nota_conductor", etiqueta: "Nota conductor", icon: <ChatCircle /> },
]

// ─── Config por origen ───
function ConfigPorOrigen({
  campo,
  origen,
  valor,
  onValorChange,
}: {
  campo: CampoPersistente
  origen: string
  valor: string
  onValorChange: (v: string) => void
}) {
  if (origen === "excel") {
    return <span className="text-xs text-muted-foreground">—</span>
  }
  if (origen === "fijo") {
    return (
      <Input
        aria-label={`Valor fijo de ${campo.etiqueta}`}
        value={valor}
        onChange={(e) => onValorChange(e.target.value)}
        placeholder={
          campo.key === "solicitante"
            ? "Nombre del solicitante"
            : "Valor fijo (se guarda en BD)"
        }
        className="h-8"
      />
    )
  }
  if (origen === "plantilla") {
    return (
      <Input
        value={valor}
        onChange={(e) => onValorChange(e.target.value)}
        placeholder="Plantilla (ej: {pasajero.nombre} - {pasajero.telefono})"
        className="h-8"
      />
    )
  }
  return <span className="text-xs text-muted-foreground">—</span>
}

// ─── Fila persistente ───
function FilaPersistente({
  campo,
  visible,
  requerido,
  origen,
  valor,
  onVisibleChange,
  onRequeridoChange,
  onOrigenChange,
  onValorChange,
}: {
  campo: CampoPersistente
  visible: boolean
  requerido: boolean
  origen: string
  valor: string
  onVisibleChange: (v: boolean) => void
  onRequeridoChange: (v: boolean) => void
  onOrigenChange: (v: string) => void
  onValorChange: (v: string) => void
}) {
  const origenesDisponibles =
    campo.personalizable || origen === "plantilla"
      ? [...ORIGENES_BASE, ORIGEN_PLANTILLA]
      : ORIGENES_BASE

  return (
    <div className="grid grid-cols-12 items-center gap-3 border-b py-3 last:border-b-0">
      <div className="col-span-3 flex items-center gap-2">
        <span className="text-muted-foreground [&>svg]:size-4">
          {campo.icon}
        </span>
        <span className="text-sm font-medium">{campo.etiqueta}</span>
      </div>
      <div className="col-span-1 flex items-center justify-center">
        <Switch checked={visible} onCheckedChange={onVisibleChange} />
      </div>
      <div className="col-span-1 flex items-center justify-center">
        <Switch checked={requerido} onCheckedChange={onRequeridoChange} />
      </div>
      <div className="col-span-2">
        <Select value={origen} onValueChange={(v) => onOrigenChange(v ?? "")}>
          <SelectTrigger
            className="h-8 w-full"
            aria-label={`Origen de ${campo.etiqueta}`}
          >
            <SelectValue placeholder="Origen">
              {
                origenesDisponibles.find((opcion) => opcion.value === origen)
                  ?.label
              }
            </SelectValue>
          </SelectTrigger>
          <SelectContent>
            {origenesDisponibles.map((o) => (
              <SelectItem key={o.value} value={o.value}>
                {o.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>
      <div className="col-span-5 min-w-0">
        <ConfigPorOrigen
          campo={campo}
          origen={origen}
          valor={valor}
          onValorChange={onValorChange}
        />
      </div>
    </div>
  )
}

// ─── Fila directo ───
function FilaDirecto({
  campo,
  requerido,
  onRequeridoChange,
}: {
  campo: { etiqueta: string; icon: React.ReactNode }
  requerido: boolean
  onRequeridoChange: (v: boolean) => void
}) {
  return (
    <div className="grid grid-cols-12 items-center gap-3 border-b py-3 last:border-b-0">
      <div className="col-span-9 flex items-center gap-2">
        <span className="text-muted-foreground [&>svg]:size-4">
          {campo.icon}
        </span>
        <span className="text-sm font-medium">{campo.etiqueta}</span>
      </div>
      <div className="col-span-3 flex items-center gap-2">
        <Switch checked={requerido} onCheckedChange={onRequeridoChange} />
        <Label className="text-sm">Requerido en Excel</Label>
      </div>
    </div>
  )
}

// ─── Tipos ───
type Config = {
  visible: boolean
  requerido: boolean
  origen: string
  valor: string
}

export type ModeloCargaFormValue = {
  id?: number
  nombre: string
  descripcion: string | null
  tipo: "persistente" | "directo"
  convenio_id: number | null
  convenio_nombre: string | null
  convenio_account_code: string | null
  activo: boolean
  campos: Record<string, any>
}

type Props = {
  modelo?: ModeloCargaFormValue
  onSaved?: () => void
  esClon?: boolean
}

export default function ModeloCargaForm({
  modelo,
  onSaved,
  esClon = false,
}: Props) {
  const router = useRouter()
  const { mutate } = useSWRConfig()
  const esEdicion = !!modelo?.id

  // Bloque A
  const [nombre, setNombre] = React.useState(modelo?.nombre ?? "")
  const [descripcion, setDescripcion] = React.useState(
    modelo?.descripcion ?? ""
  )
  const [tipo, setTipo] = React.useState<"persistente" | "directo">(
    modelo?.tipo ?? "persistente"
  )
  const [activo, setActivo] = React.useState(modelo?.activo ?? true)

  // Convenio (combobox)
  const [convenio, setConvenio] = React.useState<Convenio | null>(
    modelo?.convenio_id != null
      ? {
          id: modelo.convenio_id,
          displayName: modelo.convenio_nombre ?? "",
          accountCode: modelo.convenio_account_code ?? "",
        }
      : null
  )

  const [capacidadMinima, setCapacidadMinima] = React.useState(
    String(modelo?.campos?.atributo?.capacidad_minima ?? "")
  )

  // Atributo (combobox)
  const [capability, setCapability] = React.useState<Capability | null>(
    modelo?.campos?.atributo?.capability_id != null
      ? {
          id: modelo.campos.atributo.capability_id,
          shortCode: modelo.campos.atributo.short_code ?? "",
          name: modelo.campos.atributo.name ?? "",
        }
      : null
  )

  // Clave de búsqueda
  const [claveBusqueda, setClaveBusqueda] = React.useState<"rut" | "telefono">(
    modelo?.campos?.rut?.clave_busqueda
      ? "rut"
      : modelo?.campos?.telefono?.clave_busqueda
        ? "telefono"
        : "rut"
  )

  // Bloque B persistente
  const [configPersistente, setConfigPersistente] = React.useState<
    Record<string, Config>
  >(() => {
    const base = Object.fromEntries(
      CAMPOS_PERSISTENTE.map((c) => [
        c.key,
        {
          visible: true,
          requerido: false,
          origen: c.origenInicial ?? "excel",
          valor: "",
        },
      ])
    )
    if (modelo?.campos) {
      for (const k of Object.keys(modelo.campos)) {
        if ((base as any)[k]) {
          ;(base as any)[k] = {
            visible: !!modelo.campos[k].visible,
            requerido: !!modelo.campos[k].requerido,
            origen: modelo.campos[k].origen ?? "excel",
            valor:
              modelo.campos[k].origen === "plantilla"
                ? (modelo.campos[k].plantilla ?? modelo.campos[k].valor ?? "")
                : (modelo.campos[k].valor ?? modelo.campos[k].plantilla ?? ""),
          }
        }
      }
    }
    return base as Record<string, Config>
  })

  // Bloque B directo
  const [requeridosDirecto, setRequeridosDirecto] = React.useState<
    Record<string, boolean>
  >(() => {
    const base = Object.fromEntries(CAMPOS_DIRECTO.map((c) => [c.key, false]))
    if (modelo?.campos) {
      for (const k of Object.keys(modelo.campos)) {
        if (k in base) (base as any)[k] = !!modelo.campos[k].requerido
      }
    }
    return base as Record<string, boolean>
  })

  const [accionGuardado, setAccionGuardado] = React.useState<
    "borrador" | "activar" | null
  >(null)
  const saving = accionGuardado !== null

  const updatePersistente = (key: string, patch: Partial<Config>) =>
    setConfigPersistente((prev) => ({
      ...prev,
      [key]: { ...prev[key], ...patch },
    }))

  // ─── Construir campos ───
  const [sentido, setSentido] = React.useState<"directo" | "invertido">(
    modelo?.campos?._sentido_direcciones === "invertido"
      ? "invertido"
      : "directo"
  )

  const construirCampos = (): Record<string, any> => {
    const out: Record<string, any> = {}

    if (tipo === "persistente") {
      for (const c of CAMPOS_PERSISTENTE) {
        const cfg = configPersistente[c.key]
        const base: any = {
          visible: cfg.visible,
          requerido: cfg.requerido,
          origen: cfg.origen,
        }
        if (cfg.origen === "fijo") base.valor = cfg.valor
        if (cfg.origen === "plantilla") base.plantilla = cfg.valor
        if (c.key === "rut") base.clave_busqueda = claveBusqueda === "rut"
        if (c.key === "telefono")
          base.clave_busqueda = claveBusqueda === "telefono"
        out[c.key] = base
      }
    } else {
      for (const c of CAMPOS_DIRECTO) {
        out[c.key] = {
          visible: true,
          requerido: requeridosDirecto[c.key] ?? false,
          origen: "excel",
        }
      }
      // En directo, la clave de búsqueda no se usa, pero la dejamos por consistencia
    }

    // Atributo (capability)
    if (capability) {
      out.atributo = {
        visible: true,
        requerido: false,
        origen: "fijo",
        capability_id: capability.id,
        short_code: capability.shortCode,
        name: capability.name,
        ...(capacidadMinima ? { capacidad_minima: Number(capacidadMinima) } : {}),
      }
    }

    if (tipo === "persistente") out._sentido_direcciones = sentido
    return out
  }

  const [camposIniciales] = React.useState(() =>
    esClon ? construirCampos() : null
  )

  function camposParaGuardar() {
    const actuales = construirCampos()
    if (!camposIniciales || !modelo || tipo !== modelo.tipo) return actuales

    // Una copia conserva los valores originales que el usuario no editó.
    const copia = { ...modelo.campos }
    for (const clave of new Set([
      ...Object.keys(camposIniciales),
      ...Object.keys(actuales),
    ])) {
      const inicial = camposIniciales[clave]
      const actual = actuales[clave]
      if (JSON.stringify(inicial) === JSON.stringify(actual)) continue
      if (actual === undefined) {
        delete copia[clave]
      } else if (
        inicial &&
        typeof inicial === "object" &&
        typeof actual === "object" &&
        copia[clave]
      ) {
        const campo = { ...copia[clave] }
        for (const propiedad of new Set([
          ...Object.keys(inicial),
          ...Object.keys(actual),
        ])) {
          if (inicial[propiedad] === actual[propiedad]) continue
          if (propiedad in actual) campo[propiedad] = actual[propiedad]
          else delete campo[propiedad]
        }
        copia[clave] = campo
      } else {
        copia[clave] = actual
      }
    }
    return copia
  }

  const guardar = async (activar: boolean) => {
    if (
      capacidadMinima &&
      (!capability || !Number.isSafeInteger(Number(capacidadMinima)) || Number(capacidadMinima) < 1)
    ) {
      notify.error("Selecciona un atributo e ingresa una capacidad mínima entera mayor que cero.")
      return
    }

    if (!nombre.trim()) {
      notify.error("El nombre es obligatorio")
      return
    }

    if (tipo === "persistente" && !convenio?.accountCode?.trim()) {
      notify.error("Selecciona un convenio con código")
      return
    }

    setAccionGuardado(activar ? "activar" : "borrador")
    try {
      const payload = {
        nombre: nombre.trim(),
        descripcion: descripcion.trim() || null,
        tipo,
        convenio_id: convenio?.id ?? null,
        convenio_nombre: convenio?.displayName ?? null,
        convenio_account_code: convenio?.accountCode ?? null,
        activo: activar,
        campos: camposParaGuardar(),
      }
      console.log("PAYLOAD A ENVIAR:", JSON.stringify(payload, null, 2))
      const url = esEdicion
        ? `/api/sistema/modelos-carga/${modelo!.id}`
        : `/api/sistema/modelos-carga`
      const method = esEdicion ? "PUT" : "POST"

      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      })

      if (!res.ok) {
        const err = await res.json().catch(() => ({}))
        throw new Error(err.detail || "Error al guardar")
      }

      if (esEdicion) {
        await mutate(
          url,
          (actual: ModeloCargaFormValue | undefined) => ({
            ...actual,
            ...payload,
            id: modelo?.id,
          }),
          { revalidate: false }
        )
      }

      await mutate(
        (key) =>
          key === "modelos-carga" ||
          (Array.isArray(key) && key[0] === "modelos-carga"),
        undefined,
        { revalidate: true }
      )

      notify.success(esEdicion ? "Modelo actualizado" : "Modelo creado")
      onSaved?.()
      router.push("/dashboard/sistema/modelos-carga")
    } catch (e: any) {
      notify.error(e.message || "Error al guardar")
    } finally {
      setAccionGuardado(null)
    }
  }

  return (
    <div className="mx-auto flex w-full max-w-5xl flex-col gap-6 py-8">
      <Card>
        <CardHeader>
          <div className="flex items-center gap-3">
            <div
              aria-hidden="true"
              className="grid size-11 shrink-0 place-items-center rounded-xl bg-muted"
            >
              {esEdicion ? (
                <PencilSimple className="size-5" />
              ) : esClon ? (
                <Copy className="size-5" />
              ) : (
                <Plus className="size-5" />
              )}
            </div>
            <div className="min-w-0 space-y-1">
              <p className="text-xs text-muted-foreground">
                Administración de modelos de carga
              </p>
              <h1 className="text-xl font-semibold">
                {esEdicion
                  ? "Editar modelo de carga"
                  : esClon
                    ? "Clonar modelo de carga"
                    : "Nuevo modelo de carga"}
              </h1>
              <CardDescription>
                Personaliza la estructura y el comportamiento de las cargas
                masivas.
              </CardDescription>
            </div>
          </div>
        </CardHeader>
        {modelo && (
          <CardContent>
            <div className="flex flex-wrap items-end justify-between gap-3 border-t pt-4">
              <div className="min-w-0 space-y-1">
                <p className="text-xs text-muted-foreground">
                  Modelo seleccionado
                </p>
                <p className="text-sm font-semibold break-words">
                  {modelo.nombre}
                </p>
              </div>
              <div className="flex flex-wrap gap-1.5">
                <Badge
                  variant="secondary"
                  className={
                    modelo.activo
                      ? "bg-emerald-500/15 text-emerald-700 dark:text-emerald-400"
                      : undefined
                  }
                >
                  {modelo.activo ? "Activo" : "Inactivo"}
                </Badge>
                <Badge variant="secondary" className="capitalize">
                  {modelo.tipo}
                </Badge>
              </div>
            </div>
          </CardContent>
        )}
      </Card>

      {/* Bloque A */}
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <div>
              <CardTitle>Configuración general</CardTitle>
              <CardDescription>
                Datos que se repiten en todos los servicios del modelo
              </CardDescription>
            </div>
            <div className="flex items-center gap-2">
              <Switch checked={activo} onCheckedChange={setActivo} />
              <Label>Activo</Label>
            </div>
          </div>
        </CardHeader>
        <CardContent className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div className="flex flex-col gap-1.5">
            <Label>Nombre *</Label>
            <Input
              value={nombre}
              onChange={(e) => setNombre(e.target.value)}
              placeholder="Ej: Hualpén — carga estándar"
            />
          </div>
          <div className="flex flex-col gap-1.5">
            <Label>Descripción</Label>
            <Input
              value={descripcion}
              onChange={(e) => setDescripcion(e.target.value)}
              placeholder="Descripción opcional"
            />
          </div>
          <div className="col-span-full space-y-2">
            <Label id="tipo-modelo">Tipo de modelo</Label>
            <RadioGroup
              aria-labelledby="tipo-modelo"
              value={tipo}
              className="sm:grid-cols-2"
              onValueChange={(valor) => {
                if (valor === "persistente" || valor === "directo")
                  setTipo(valor)
              }}
            >
              <Label className="flex cursor-pointer items-start gap-3 rounded-lg border p-3 has-data-checked:border-primary/50 has-data-checked:bg-accent">
                <Database className="size-5 shrink-0" />
                <span className="flex-1 space-y-1">
                  <span className="block font-medium">Persistente</span>
                  <span className="block text-xs text-muted-foreground">
                    Usa los pasajeros guardados del convenio.
                  </span>
                </span>
                <RadioGroupItem value="persistente" />
              </Label>
              <Label className="flex cursor-pointer items-start gap-3 rounded-lg border p-3 has-data-checked:border-primary/50 has-data-checked:bg-accent">
                <TableIcon className="size-5 shrink-0" />
                <span className="flex-1 space-y-1">
                  <span className="block font-medium">Directo</span>
                  <span className="block text-xs text-muted-foreground">
                    Usa los datos del archivo Excel.
                  </span>
                </span>
                <RadioGroupItem value="directo" />
              </Label>
            </RadioGroup>
          </div>
          <div className="flex flex-col gap-1.5">
            <Label>Convenio *</Label>
            <ConvenioCombobox value={convenio} onChange={setConvenio} />
            {convenio && (
              <p className="text-xs text-muted-foreground">
                Código de cuenta: {convenio.accountCode}
              </p>
            )}
          </div>
          <div className="flex flex-col gap-1.5">
            <Label>Atributo</Label>
            <CapabilityCombobox value={capability} onChange={setCapability} />
          </div>
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="capacidad-minima">Capacidad mínima</Label>
            <Input
              id="capacidad-minima"
              type="number"
              min={1}
              step={1}
              value={capacidadMinima}
              onChange={(event) => setCapacidadMinima(event.target.value)}
              placeholder="Ej. 4"
              aria-describedby="capacidad-minima-ayuda"
            />
            <p id="capacidad-minima-ayuda" className="text-xs text-muted-foreground">
              Si el grupo supera esta cantidad, se agrega VAN. Para un auto de 4 pasajeros, ingresa 4.
            </p>
          </div>
        </CardContent>
      </Card>

      {tipo === "persistente" && (
        <Card>
          <CardHeader>
            <CardTitle>Nómina y direcciones</CardTitle>
            <CardDescription>
              Los modelos de este convenio comparten la lista de pasajeros. Cada
              modelo define cómo usar sus direcciones al preparar un servicio.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-2">
            <Label htmlFor="sentido-direcciones">Sentido del viaje</Label>
            <Select
              value={sentido}
              onValueChange={(valor) => {
                if (valor === "directo" || valor === "invertido")
                  setSentido(valor)
              }}
            >
              <SelectTrigger
                id="sentido-direcciones"
                aria-describedby="ayuda-sentido-direcciones"
                className="w-full sm:max-w-sm"
              >
                <SelectValue>
                  {sentido === "directo"
                    ? "Origen → Destino"
                    : "Destino → Origen (retorno)"}
                </SelectValue>
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="directo">Origen → Destino</SelectItem>
                <SelectItem value="invertido">
                  Destino → Origen (retorno)
                </SelectItem>
              </SelectContent>
            </Select>
            <div
              aria-hidden="true"
              className="flex items-center gap-3 rounded-lg border bg-muted/30 p-3 sm:p-4"
            >
              <div className="flex-1 rounded-md border border-emerald-500/25 bg-emerald-500/10 p-3 text-center">
                <p className="font-medium">
                  {sentido === "directo" ? "Origen" : "Destino"}
                </p>
                <p className="text-xs text-muted-foreground">
                  Inicio del viaje
                </p>
              </div>
              <ArrowRight className="size-5 shrink-0 text-muted-foreground" />
              <div className="flex-1 rounded-md border border-blue-500/25 bg-blue-500/10 p-3 text-center">
                <p className="font-medium">
                  {sentido === "directo" ? "Destino" : "Origen"}
                </p>
                <p className="text-xs text-muted-foreground">Fin del viaje</p>
              </div>
            </div>
            <p
              id="ayuda-sentido-direcciones"
              className="text-sm text-muted-foreground"
            >
              {sentido === "directo"
                ? "El viaje comienza en el origen guardado del pasajero y termina en su destino."
                : "El viaje comienza en el destino guardado y termina en el origen. La ficha del pasajero conserva ambas direcciones."}
            </p>
          </CardContent>
        </Card>
      )}

      {/* Clave de búsqueda */}
      {tipo === "persistente" && (
        <Card>
          <CardHeader>
            <CardTitle>Identificación del pasajero</CardTitle>
            <CardDescription>
              Elige cuál de los dos campos identifica al pasajero en la carga
            </CardDescription>
          </CardHeader>
          <CardContent>
            <RadioGroup
              value={claveBusqueda}
              onValueChange={(v) =>
                setClaveBusqueda((v as "rut" | "telefono") ?? "rut")
              }
              className="sm:grid-cols-2"
            >
              <Label className="flex cursor-pointer items-start gap-3 rounded-lg border p-3 has-data-checked:border-primary/50 has-data-checked:bg-accent">
                <IdentificationCard
                  className="size-5 shrink-0"
                  aria-hidden="true"
                />
                <span className="flex-1 space-y-1">
                  <span className="block font-medium">RUT</span>
                  <span className="block text-xs text-muted-foreground">
                    Valida e identifica al pasajero por su RUT.
                  </span>
                </span>
                <RadioGroupItem value="rut" />
              </Label>
              <Label className="flex cursor-pointer items-start gap-3 rounded-lg border p-3 has-data-checked:border-primary/50 has-data-checked:bg-accent">
                <Phone className="size-5 shrink-0" aria-hidden="true" />
                <span className="flex-1 space-y-1">
                  <span className="block font-medium">Teléfono</span>
                  <span className="block text-xs text-muted-foreground">
                    Valida e identifica al pasajero por su número de teléfono.
                  </span>
                </span>
                <RadioGroupItem value="telefono" />
              </Label>
            </RadioGroup>
          </CardContent>
        </Card>
      )}

      {/* Bloque B */}
      <Card>
        <CardHeader>
          <CardTitle>Configuración de campos</CardTitle>
          <CardDescription>
            {tipo === "persistente"
              ? "Configura qué campos se usan, si son obligatorios y de dónde viene su valor."
              : "Marca qué campos son obligatorios en el Excel. Todos los valores vienen de la planilla."}
          </CardDescription>
        </CardHeader>
        <CardContent>
          {tipo === "persistente" ? (
            <>
              <div className="grid grid-cols-12 gap-3 border-b pb-2 text-xs font-medium text-muted-foreground">
                <div className="col-span-3">Campo</div>
                <div className="col-span-1 text-center">Visible</div>
                <div className="col-span-1 text-center">Requerido</div>
                <div className="col-span-2">Origen</div>
                <div className="col-span-5">Configuración</div>
              </div>
              {CAMPOS_PERSISTENTE.map((c) => {
                const cfg = configPersistente[c.key]
                return (
                  <FilaPersistente
                    key={c.key}
                    campo={c}
                    visible={cfg.visible}
                    requerido={cfg.requerido}
                    origen={cfg.origen}
                    valor={cfg.valor}
                    onVisibleChange={(v) =>
                      updatePersistente(c.key, { visible: v })
                    }
                    onRequeridoChange={(v) =>
                      updatePersistente(c.key, { requerido: v })
                    }
                    onOrigenChange={(v) =>
                      updatePersistente(c.key, { origen: v })
                    }
                    onValorChange={(v) =>
                      updatePersistente(c.key, { valor: v })
                    }
                  />
                )
              })}
            </>
          ) : (
            <>
              <div className="grid grid-cols-12 gap-3 border-b pb-2 text-xs font-medium text-muted-foreground">
                <div className="col-span-9">Campo</div>
                <div className="col-span-3">Requerido</div>
              </div>
              {CAMPOS_DIRECTO.map((c) => (
                <FilaDirecto
                  key={c.key}
                  campo={c}
                  requerido={requeridosDirecto[c.key] ?? false}
                  onRequeridoChange={(v) =>
                    setRequeridosDirecto((prev) => ({ ...prev, [c.key]: v }))
                  }
                />
              ))}
            </>
          )}
        </CardContent>
      </Card>
      <Card aria-busy={saving}>
        <CardHeader>
          <CardTitle>Guardar configuración</CardTitle>
          <CardDescription>
            Guarda el modelo como borrador o déjalo activo para su uso.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <span className="sr-only" role="status">
            {saving ? "Guardando modelo de carga" : ""}
          </span>
          <div className="flex flex-wrap justify-end gap-2">
            <Button
              variant="outline"
              onClick={() => router.push("/dashboard/sistema/modelos-carga")}
              disabled={saving}
            >
              <XCircle /> Cancelar
            </Button>
            <Button
              variant="outline"
              onClick={() => guardar(false)}
              disabled={saving}
            >
              {accionGuardado === "borrador" ? (
                <>
                  <Spinner aria-hidden="true" /> Guardando borrador…
                </>
              ) : (
                <>
                  <FloppyDisk /> Guardar borrador
                </>
              )}
            </Button>
            <Button onClick={() => guardar(true)} disabled={saving}>
              {accionGuardado === "activar" ? (
                <>
                  <Spinner aria-hidden="true" /> Guardando y activando…
                </>
              ) : (
                <>
                  <CheckCircle /> Guardar y activar
                </>
              )}
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}
