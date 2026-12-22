"use client"

import { useRef, useState, type FormEvent } from "react"
import {
  Buildings,
  CurrencyDollar,
  LinkSimple,
  MagnifyingGlass,
  Plus,
  PencilSimple,
  Power,
  WarningCircle,
} from "@phosphor-icons/react"
import { Spinner } from "@/components/ui/spinner"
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
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog"
import {
  ContextMenu,
  ContextMenuContent,
  ContextMenuItem,
  ContextMenuTrigger,
} from "@/components/ui/context-menu"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { useUser } from "@/components/user-provider"
import ConvenioCombobox from "@/app/dashboard/sistema/modelos-carga/components/convenio-combobox"
import type { Convenio } from "@/app/dashboard/sistema/modelos-carga/hooks/use-catalogos"

import { notify } from "@/lib/toast"
import { useGestionTarifaria } from "./hooks/use-gestion-tarifaria"
import { guardarRegistroTarifario } from "./services/tarifaria-api"

const formatoImporte = new Intl.NumberFormat("es-CL", {
  maximumFractionDigits: 4,
  useGrouping: false,
})

const pestanas = [
  {
    id: "asignaciones",
    icono: LinkSimple,
    nombre: "Tarifa por clientes",
    accion: "Asignar tarifa",
    columnas: ["Tarifa", "Cliente"],
  },
  {
    id: "tarifas",
    icono: CurrencyDollar,
    nombre: "Tarifas",
    accion: "Agregar tarifa",
    columnas: ["Tipo móvil", "TAG", "Minuto", "Kilómetro", "Bajada bandera"],
  },
  {
    id: "clientes",
    icono: Buildings,
    nombre: "Clientes",
    accion: "Agregar cliente",
    columnas: ["Cliente", "Código"],
  },
] as const

type Pestana = (typeof pestanas)[number]["id"]
export default function Page() {
  const { user, hasPermiso } = useUser()
  const puedeEjecutar = hasPermiso(
    "configuracion.gestion-tarifaria",
    "EJECUTAR"
  )
  const [pestana, setPestana] = useState<Pestana>("asignaciones")
  const {
    data,
    isLoading,
    error: errorConsulta,
    mutate,
  } = useGestionTarifaria()
  const [porDesactivar, setPorDesactivar] = useState<{
    id: number
    nombre: string
  } | null>(null)
  const [guardando, setGuardando] = useState(false)
  const guardadoEnCurso = useRef(false)
  const clientes = data?.clientes ?? []
  const tarifas = data?.tarifas ?? []
  const registros = {
    clientes: clientes.map((cliente) => ({
      ...cliente,
      valores: [cliente.convenio_nombre, cliente.convenio_account_code],
    })),
    tarifas: tarifas.map((tarifa) => ({
      ...tarifa,
      valores: [
        tarifa.movil,
        tarifa.capacidad,
        tarifa.tag,
        tarifa.minuto,
        tarifa.kilometro,
        tarifa.bandera,
      ],
    })),
    asignaciones: (data?.asignaciones ?? []).map((asignacion) => {
      const cliente = clientes.find(({ id }) => id === asignacion.cliente_id)
      const tarifa = tarifas.find(({ id }) => id === asignacion.tarifa_id)
      return {
        ...asignacion,
        valores: [tarifa?.movil ?? "—", cliente?.convenio_nombre ?? "—"],
        codigoBusqueda: cliente?.convenio_account_code ?? "",
      }
    }),
  }
  const [busqueda, setBusqueda] = useState("")
  const [abierto, setAbierto] = useState(false)
  const [editandoId, setEditandoId] = useState<number | null>(null)
  const tarifaEditada = tarifas.find(({ id }) => id === editandoId)
  const asignacionEditada = data?.asignaciones.find(
    ({ id }) => id === editandoId
  )
  const registroEditado = registros[pestana].find(({ id }) => id === editandoId)
  const [convenio, setConvenio] = useState<Convenio | null>(null)
  const [error, setError] = useState("")
  const actual = pestanas.find((item) => item.id === pestana) ?? pestanas[0]
  const visibles = registros[pestana].filter((registro) =>
    [
      ...registro.valores,
      "codigoBusqueda" in registro ? registro.codigoBusqueda : "",
    ]
      .join(" ")
      .toLocaleLowerCase("es-CL")
      .includes(busqueda.trim().toLocaleLowerCase("es-CL"))
  )
  const puedeAsignar =
    registros.clientes.length > 0 && registros.tarifas.length > 0

  function abrirEdicion(id: number) {
    if (!puedeEjecutar || guardadoEnCurso.current) return
    const cliente =
      pestana === "clientes"
        ? clientes.find((item) => item.id === id)
        : undefined
    setConvenio(
      cliente
        ? {
            id: cliente.convenio_id,
            displayName: cliente.convenio_nombre,
            accountCode: cliente.convenio_account_code,
          }
        : null
    )
    setEditandoId(id)
    setError("")
    setAbierto(true)
  }

  async function cambiarEstado(id: number, activo: boolean) {
    if (!puedeEjecutar || guardadoEnCurso.current) return
    guardadoEnCurso.current = true
    setGuardando(true)
    try {
      await guardarRegistroTarifario(pestana, { activo }, id)
      setPorDesactivar(null)
      notify.success(activo ? "Registro activado" : "Registro desactivado")
      await mutate().catch(() => undefined)
    } catch (fallo) {
      notify.error(
        fallo instanceof Error ? fallo.message : "No se pudo cambiar el estado"
      )
    } finally {
      guardadoEnCurso.current = false
      setGuardando(false)
    }
  }

  async function guardar(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!puedeEjecutar || !user || guardadoEnCurso.current) return
    const datos = new FormData(event.currentTarget)
    const leer = (campo: string) => String(datos.get(campo) ?? "").trim()
    const payload: Record<string, string | number | boolean> = {
      activo: leer("estado") === "activo",
    }
    if (pestana === "clientes") {
      if (!convenio) return setError("Selecciona un convenio.")
      payload.convenio_id = convenio.id
      payload.convenio_nombre = convenio.displayName
      payload.convenio_account_code = convenio.accountCode
    } else if (pestana === "tarifas") {
      payload.movil = leer("movil")
      payload.capacidad = leer("capacidad")
      for (const campo of ["tag", "minuto", "kilometro", "bandera"]) {
        payload[campo] = leer(campo).replace(",", ".")
      }
    } else {
      payload.cliente_id = Number(leer("cliente"))
      payload.tarifa_id = Number(leer("tarifa"))
    }
    setError("")
    guardadoEnCurso.current = true
    setGuardando(true)
    try {
      await guardarRegistroTarifario(pestana, payload, editandoId ?? undefined)
      setAbierto(false)
      notify.success("Registro guardado")
      await mutate().catch(() => undefined)
    } catch (fallo) {
      setError(
        fallo instanceof Error
          ? fallo.message
          : "No se pudo guardar el registro"
      )
    } finally {
      guardadoEnCurso.current = false
      setGuardando(false)
    }
  }

  return (
    <div className="space-y-6 p-4 sm:p-6">
      <header className="rounded-xl border bg-card px-5 py-4">
        <h1 className="text-2xl font-semibold">Gestión tarifaria</h1>
        <p className="text-sm text-muted-foreground">
          Administra clientes, tarifas y sus asignaciones.
        </p>
      </header>
      {errorConsulta && (
        <p
          role="alert"
          className="flex items-center gap-2 rounded-lg border border-destructive/30 bg-destructive/5 p-3 text-sm text-destructive"
        >
          <WarningCircle className="size-4 shrink-0" aria-hidden="true" />
          {errorConsulta.message}
        </p>
      )}
      <Tabs
        value={pestana}
        onValueChange={(valor) => {
          if (guardadoEnCurso.current) return
          const seleccion = pestanas.find(({ id }) => id === valor)
          if (seleccion) {
            setPestana(seleccion.id)
            setBusqueda("")
          }
        }}
      >
        <TabsList className="max-w-full overflow-x-auto">
          {pestanas.map(({ id, nombre, icono: Icono }) => (
            <TabsTrigger key={id} value={id}>
              <Icono aria-hidden="true" /> {nombre}
            </TabsTrigger>
          ))}
        </TabsList>
        <TabsContent value={pestana} className="rounded-xl border bg-card">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b p-4">
            <div className="min-w-0 flex-1 basis-56 sm:max-w-sm">
              <div className="relative">
                <MagnifyingGlass
                  className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground"
                  aria-hidden="true"
                />
                <Input
                  className="w-full pl-9"
                  value={busqueda}
                  onChange={(event) => setBusqueda(event.target.value)}
                  aria-label="Buscar registros"
                  placeholder={
                    pestana === "tarifas"
                      ? "Buscar por tipo móvil o capacidad…"
                      : "Buscar por nombre o código…"
                  }
                />
              </div>
            </div>
            {puedeEjecutar && (
              <Dialog
                open={abierto}
                onOpenChange={(open) => {
                  if (!guardadoEnCurso.current) setAbierto(open)
                }}
              >
                <DialogTrigger
                  render={
                    <Button
                      className="rounded-full"
                      onClick={() => {
                        setEditandoId(null)
                        setError("")
                        setConvenio(null)
                      }}
                      disabled={
                        guardando ||
                        isLoading ||
                        Boolean(errorConsulta) ||
                        (pestana === "asignaciones" && !puedeAsignar)
                      }
                    />
                  }
                >
                  <Plus /> {actual.accion}
                </DialogTrigger>
                <DialogContent className="max-h-[90dvh] overflow-y-auto sm:max-w-2xl">
                  <DialogHeader>
                    <DialogTitle>
                      {editandoId == null
                        ? actual.accion
                        : pestana === "clientes"
                          ? "Editar cliente"
                          : pestana === "tarifas"
                            ? "Editar tarifa"
                            : "Editar asignación"}
                    </DialogTitle>
                    <DialogDescription>
                      {registroEditado
                        ? registroEditado.valores.slice(0, 2).join(" · ")
                        : "Completa los datos para guardar el registro."}
                    </DialogDescription>
                  </DialogHeader>
                  <form
                    key={`${pestana}-${editandoId ?? "nuevo"}`}
                    onSubmit={guardar}
                    className="space-y-4"
                  >
                    <fieldset
                      disabled={guardando}
                      className="space-y-4 rounded-xl border bg-muted/20 p-4"
                    >
                      {pestana === "clientes" && (
                        <div className="space-y-2">
                          <Label>Convenio</Label>
                          <ConvenioCombobox
                            value={convenio}
                            onChange={setConvenio}
                          />
                        </div>
                      )}
                      {pestana === "tarifas" && (
                        <>
                          <div className="grid gap-3 sm:grid-cols-2">
                            <div className="space-y-2">
                              <Label htmlFor="movil">Tipo móvil</Label>
                              <Input
                                id="movil"
                                name="movil"
                                placeholder="Ej. Sedán"
                                defaultValue={tarifaEditada?.movil}
                                required
                              />
                            </div>
                            <div className="space-y-2">
                              <Label htmlFor="capacidad">Capacidad</Label>
                              <Input
                                id="capacidad"
                                name="capacidad"
                                placeholder="Ej. 4 pasajeros"
                                defaultValue={tarifaEditada?.capacidad}
                                required
                              />
                            </div>
                          </div>
                          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                            {[
                              ["tag", "TAG"],
                              ["minuto", "Minuto"],
                              ["kilometro", "Kilómetro"],
                              ["bandera", "Bajada de bandera"],
                            ].map(([id, etiqueta]) => (
                              <div key={id} className="space-y-2">
                                <Label htmlFor={id}>{etiqueta}</Label>
                                <Input
                                  id={id}
                                  name={id}
                                  inputMode="decimal"
                                  placeholder="0"
                                  defaultValue={
                                    tarifaEditada?.[
                                      id as
                                        | "tag"
                                        | "minuto"
                                        | "kilometro"
                                        | "bandera"
                                    ]
                                  }
                                  required
                                />
                              </div>
                            ))}
                          </div>
                        </>
                      )}
                      {pestana === "asignaciones" && (
                        <div className="grid gap-3 sm:grid-cols-2">
                          <div className="space-y-2">
                            <Label htmlFor="cliente">Cliente</Label>
                            <select
                              id="cliente"
                              name="cliente"
                              required
                              defaultValue={asignacionEditada?.cliente_id ?? ""}
                              className="h-9 w-full rounded-md border bg-background px-2 text-sm"
                            >
                              <option value="" disabled>
                                Seleccionar cliente
                              </option>
                              {registros.clientes.map(({ id, valores }) => (
                                <option key={id} value={id}>
                                  {valores.join(" · ")}
                                </option>
                              ))}
                            </select>
                          </div>
                          <div className="space-y-2">
                            <Label htmlFor="tarifa">Tarifa</Label>
                            <select
                              id="tarifa"
                              name="tarifa"
                              required
                              defaultValue={asignacionEditada?.tarifa_id ?? ""}
                              className="h-9 w-full rounded-md border bg-background px-2 text-sm"
                            >
                              <option value="" disabled>
                                Seleccionar tarifa
                              </option>
                              {registros.tarifas.map(({ id, valores }) => (
                                <option key={id} value={id}>
                                  {valores[0]} · {valores[1]}
                                </option>
                              ))}
                            </select>
                          </div>
                        </div>
                      )}
                      <div className="space-y-2">
                        <Label htmlFor="estado">Estado</Label>
                        <select
                          id="estado"
                          name="estado"
                          defaultValue={
                            registroEditado && !registroEditado.activo
                              ? "inactivo"
                              : "activo"
                          }
                          className="h-9 w-full rounded-md border bg-background px-2 text-sm"
                        >
                          <option value="activo">Activo</option>
                          <option value="inactivo">Inactivo</option>
                        </select>
                      </div>
                    </fieldset>
                    {error && (
                      <p role="alert" className="text-sm text-destructive">
                        {error}
                      </p>
                    )}
                    <DialogFooter>
                      <Button
                        type="button"
                        variant="outline"
                        disabled={guardando}
                        onClick={() => setAbierto(false)}
                      >
                        Cancelar
                      </Button>
                      <Button type="submit" disabled={guardando}>
                        {guardando && <Spinner aria-hidden="true" />}
                        {guardando ? "Guardando…" : "Guardar"}
                      </Button>
                    </DialogFooter>
                  </form>
                </DialogContent>
              </Dialog>
            )}
          </div>
          {pestana === "asignaciones" && !puedeAsignar && (
            <p className="border-b px-4 py-3 text-sm text-muted-foreground">
              Agrega un cliente y una tarifa para poder asignarlos.
            </p>
          )}
          <div>
            <Table aria-label={actual.nombre}>
              <TableHeader className="bg-muted/40">
                <TableRow>
                  {actual.columnas.map((columna, indice) => (
                    <TableHead
                      key={columna}
                      className={
                        pestana === "tarifas" && indice >= 1
                          ? "text-center"
                          : undefined
                      }
                    >
                      {columna}
                    </TableHead>
                  ))}
                  <TableHead>Estado</TableHead>
                  {pestana === "clientes" && (
                    <TableHead>Fecha de creación</TableHead>
                  )}
                  <TableHead>Creado por</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {visibles.length === 0 && (
                  <TableRow>
                    <TableCell
                      colSpan={
                        actual.columnas.length +
                        (pestana === "clientes" ? 3 : 2)
                      }
                      className="py-8 text-center text-muted-foreground"
                    >
                      {isLoading ? (
                        <span
                          role="status"
                          className="inline-flex items-center gap-2"
                        >
                          <Spinner aria-hidden="true" /> Cargando registros…
                        </span>
                      ) : errorConsulta ? (
                        "No se pudieron mostrar los registros."
                      ) : busqueda ? (
                        "No hay coincidencias para esta búsqueda."
                      ) : (
                        "Todavía no hay registros en esta pestaña."
                      )}
                    </TableCell>
                  </TableRow>
                )}
                {visibles.map((registro) => {
                  const celdas = (
                    <>
                      {registro.valores
                        .filter(
                          (_, indice) => pestana !== "tarifas" || indice !== 1
                        )
                        .map((valor, indice) => (
                          <TableCell
                            key={indice}
                            className={
                              pestana === "tarifas" && indice >= 1
                                ? "text-center tabular-nums"
                                : indice === 0
                                  ? "font-medium"
                                  : undefined
                            }
                          >
                            {pestana === "tarifas" &&
                            indice >= 1 &&
                            Number.isFinite(Number(valor))
                              ? `$${formatoImporte.format(Number(valor))}`
                              : valor}
                          </TableCell>
                        ))}
                      <TableCell>
                        <Badge
                          variant="outline"
                          className={
                            registro.activo
                              ? "border-emerald-500/30 bg-emerald-500/10 text-emerald-700 dark:text-emerald-400"
                              : "text-muted-foreground"
                          }
                        >
                          {registro.activo ? "Activo" : "Inactivo"}
                        </Badge>
                      </TableCell>
                      {pestana === "clientes" && (
                        <TableCell>
                          {new Date(
                            registro.created_at.slice(0, 10) + "T12:00:00Z"
                          ).toLocaleDateString("es-CL", {
                            timeZone: "America/Santiago",
                          })}
                        </TableCell>
                      )}
                      <TableCell>
                        {registro.creado_por ??
                          `Usuario #${registro.created_by}`}
                      </TableCell>
                    </>
                  )
                  if (!puedeEjecutar)
                    return <TableRow key={registro.id}>{celdas}</TableRow>
                  return (
                    <ContextMenu key={registro.id}>
                      <ContextMenuTrigger
                        render={<TableRow className="cursor-context-menu" />}
                      >
                        {celdas}
                      </ContextMenuTrigger>
                      <ContextMenuContent>
                        <ContextMenuItem
                          disabled={guardando}
                          onClick={() => abrirEdicion(registro.id)}
                        >
                          <PencilSimple aria-hidden="true" /> Editar
                        </ContextMenuItem>
                        <ContextMenuItem
                          disabled={guardando}
                          onClick={() => {
                            if (registro.activo) {
                              setPorDesactivar({
                                id: registro.id,
                                nombre: registro.valores
                                  .slice(0, 2)
                                  .join(" · "),
                              })
                            } else {
                              void cambiarEstado(registro.id, true)
                            }
                          }}
                        >
                          <Power aria-hidden="true" />{" "}
                          {registro.activo ? "Desactivar" : "Activar"}
                        </ContextMenuItem>
                      </ContextMenuContent>
                    </ContextMenu>
                  )
                })}
              </TableBody>
            </Table>
          </div>
          {data && !errorConsulta && (
            <p
              role="status"
              className="border-t px-4 py-3 text-xs text-muted-foreground"
            >
              {visibles.length} de {registros[pestana].length} registros
            </p>
          )}
        </TabsContent>
      </Tabs>
      <AlertDialog
        open={porDesactivar !== null}
        onOpenChange={(open) => {
          if (!open && !guardadoEnCurso.current) setPorDesactivar(null)
        }}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>
              {pestana === "clientes"
                ? "¿Desactivar cliente?"
                : pestana === "tarifas"
                  ? "¿Desactivar tarifa?"
                  : "¿Desactivar asignación?"}
            </AlertDialogTitle>
            <AlertDialogDescription>
              {porDesactivar?.nombre} quedará en estado inactivo. Podrás volver
              a activarlo desde el menú de la fila.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={guardando}>Cancelar</AlertDialogCancel>
            <AlertDialogAction
              variant="destructive"
              disabled={guardando || !porDesactivar}
              onClick={() => {
                if (porDesactivar) void cambiarEstado(porDesactivar.id, false)
              }}
            >
              {guardando && <Spinner aria-hidden="true" />}
              {guardando ? "Desactivando…" : "Desactivar"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  )
}
