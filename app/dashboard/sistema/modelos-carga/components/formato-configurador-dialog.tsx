"use client"

import * as React from "react"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Checkbox } from "@/components/ui/checkbox"
import { Label } from "@/components/ui/label"
import { notify } from "@/lib/toast"

type TipoLibre = "texto" | "hora" | "fecha" | "numero"

type Regla =
  | "ninguna"
  | "texto"
  | "numerico"
  | "rut"
  | "exacto"
  | "nomina"
  | "fecha"
  | "hora"
type CampoModelo = {
  origen?: string
  clave_busqueda?: boolean
  visible?: boolean
  requerido?: boolean
}
type ModeloDetalle = {
  id: number
  nombre: string
  tipo: "persistente" | "directo"
  campos: Record<string, CampoModelo>
}
type Columna = {
  tipo_libre?: TipoLibre
  campo: string
  titulo: string
  seleccionada: boolean
  validacion: Regla
  valor_exacto: string
  bloqueada: boolean
  requerido: boolean
}

type Props = {
  open: boolean
  onOpenChange: (open: boolean) => void
  modeloId: number | null
  onGenerado?: () => void
}

const titulos: Record<string, string> = {
  ng: "NG",
  os: "OS",
  rut: "RUT",
  hora: "Hora",
  fecha: "Fecha",
  grupo: "Grupo",
  motivo: "Motivo",
  origen: "Origen",
  destino: "Destino",
  pasajero: "Pasajero",
  telefono: "Teléfono",
  solicitante: "Solicitante",
  centro_costo: "Centro de costo",
  nota_central: "Nota central",
  nota_conductor: "Nota conductor",
  atributo: "Atributo",
}

function crearColumnas(modelo: ModeloDetalle): Columna[] {
  return Object.entries(modelo.campos)
    .filter(
      ([campo, opciones]) =>
        opciones &&
        opciones.visible === true &&
        (modelo.tipo === "persistente" || opciones.origen === "excel") &&
        (!["origen", "destino"].includes(campo) || opciones.origen === "excel")
    )
    .map(([campo, opciones]) => ({
      campo,
      titulo: titulos[campo] ?? campo.replaceAll("_", " "),
      seleccionada:
        opciones.origen === "excel" || opciones.clave_busqueda === true,
      validacion: "ninguna" as Regla,
      valor_exacto: "",
      bloqueada:
        opciones.origen === "excel" || opciones.clave_busqueda === true,
      requerido:
        opciones.requerido === true || opciones.clave_busqueda === true,
    }))
}

async function mensajeError(response: Response): Promise<string> {
  try {
    const body = await response.json()
    if (typeof body.detail === "string") return body.detail
    if (typeof body.error === "string") return body.error
    if (typeof body.message === "string") return body.message
  } catch {
    /* respuesta no JSON */
  }
  return `Error HTTP ${response.status}`
}

export function FormatoConfiguradorDialog({
  open,
  onOpenChange,
  modeloId,
  onGenerado,
}: Props) {
  const [modelo, setModelo] = React.useState<ModeloDetalle | null>(null)
  const [columnas, setColumnas] = React.useState<Columna[]>([])
  const [cargando, setCargando] = React.useState(false)
  const [guardando, setGuardando] = React.useState(false)
  const [error, setError] = React.useState("")
  const [vistaPrevia, setVistaPrevia] = React.useState(false)

  React.useEffect(() => {
    if (!open || modeloId === null) return
    const controller = new AbortController()
    setModelo(null)
    setColumnas([])
    setError("")
    setVistaPrevia(false)
    setCargando(true)
    fetch(`/api/sistema/modelos-carga/${modeloId}`, {
      signal: controller.signal,
      cache: "no-store",
    })
      .then(async (response) => {
        if (!response.ok) throw new Error(await mensajeError(response))
        return response.json()
      })
      .then((data: ModeloDetalle) => {
        if (!data.campos || !["persistente", "directo"].includes(data.tipo)) {
          throw new Error("El modelo no tiene una configuración válida")
        }
        setModelo(data)
        setColumnas(crearColumnas(data))
      })
      .catch((err: Error) => {
        if (!controller.signal.aborted) setError(err.message)
      })
      .finally(() => {
        if (!controller.signal.aborted) setCargando(false)
      })
    return () => controller.abort()
  }, [open, modeloId])

  const actualizar = (campo: string, cambio: Partial<Columna>) =>
    setColumnas((actual) =>
      actual.map((c) => (c.campo === campo ? { ...c, ...cambio } : c))
    )

  const mover = (campo: string, delta: number) => {
    setColumnas((actual) => {
      const elegidas = actual.filter((c) => c.seleccionada)
      const indice = elegidas.findIndex((c) => c.campo === campo)
      const destino = indice + delta
      if (indice < 0 || destino < 0 || destino >= elegidas.length) return actual
      ;[elegidas[indice], elegidas[destino]] = [
        elegidas[destino],
        elegidas[indice],
      ]
      let siguiente = 0
      return actual.map((c) => (c.seleccionada ? elegidas[siguiente++] : c))
    })
  }

  const cambiarSeleccion = (campo: string, seleccionada: boolean) => {
    setColumnas((actual) => {
      const campoActual = actual.find((c) => c.campo === campo)
      if (!campoActual || campoActual.bloqueada) return actual
      const otros = actual.filter((c) => c.campo !== campo)
      const actualizado = { ...campoActual, seleccionada }
      return [...otros, actualizado]
    })
  }

  const seleccionadas = columnas.filter((c) => c.seleccionada)

  async function guardar() {
    if (!modelo || guardando) return
    setError("")
    if (!seleccionadas.length) {
      setError("Selecciona al menos una columna")
      return
    }
    if (seleccionadas.some((c) => !c.titulo.trim())) {
      setError("Todas las columnas deben tener un encabezado")
      return
    }
    if (
      seleccionadas.some(
        (c) => c.validacion === "exacto" && !c.valor_exacto.trim()
      )
    ) {
      setError(
        "Completa el valor exacto de cada columna que utilice esa validación"
      )
      return
    }
    setGuardando(true)
    try {
      const response = await fetch(
        `/api/sistema/modelos-carga/${modelo.id}/formato/generar`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            columnas: seleccionadas.map((c) => ({
              campo: c.campo,
              titulo: c.titulo.trim(),
              tipo_libre: c.tipo_libre,
              validacion: c.validacion,
              valor_exacto:
                c.validacion === "exacto" ? c.valor_exacto.trim() : null,
            })),
          }),
        }
      )
      if (!response.ok) throw new Error(await mensajeError(response))
      const data = await response.json()
      onOpenChange(false)
      notify.success(
        `Versión ${data.version} creada en BORRADOR correctamente.`
      )
      onGenerado?.()
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "No se pudo generar el formato"
      )
    } finally {
      setGuardando(false)
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="flex max-h-[90vh] w-[calc(100vw-2rem)] flex-col overflow-hidden sm:max-w-4xl">
        <DialogHeader>
          <DialogTitle>Configurar plantilla Excel</DialogTitle>
          <DialogDescription>
            {modelo
              ? `${modelo.nombre} · ${modelo.tipo === "persistente" ? "Persistente" : "Directo"}`
              : "Selecciona las columnas y sus validaciones"}
          </DialogDescription>
        </DialogHeader>
        <div className="min-h-0 flex-1 space-y-4 overflow-y-auto pr-1">
          {cargando && (
            <p className="text-sm text-muted-foreground">
              Cargando campos del modelo...
            </p>
          )}
          {error && (
            <p
              role="alert"
              className="rounded-md border border-destructive/30 bg-destructive/10 p-3 text-sm text-destructive"
            >
              {error}
            </p>
          )}
          {modelo && (
            <>
              <p className="text-sm text-muted-foreground">
                {modelo.tipo === "directo"
                  ? "Este modelo requiere todas las columnas de origen Excel. Puedes cambiar sus títulos, orden y validaciones."
                  : "Selecciona las columnas que tendrá la plantilla. Las reglas del modelo y los datos persistidos no se modifican."}
              </p>
              <div className="grid gap-4 md:grid-cols-[minmax(0,1fr)_minmax(0,1.4fr)]">
                <section className="space-y-2">
                  <h3 className="text-sm font-semibold">Campos disponibles</h3>
                  <p className="text-xs text-muted-foreground">
                    Marca los campos que quieres incorporar al Excel.
                  </p>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    disabled={guardando}
                    onClick={() =>
                      setColumnas((actual) => [
                        ...actual,
                        {
                          campo: `libre_${actual.length + 1}`,
                          titulo: "",
                          tipo_libre: "texto",
                          seleccionada: true,
                          validacion: "ninguna",
                          valor_exacto: "",
                          bloqueada: false,
                          requerido: false,
                        },
                      ])
                    }
                  >
                    Añadir campo libre
                  </Button>
                  <div className="space-y-1 rounded-lg border p-2">
                    {columnas.map((columna) => (
                      <label
                        key={columna.campo}
                        className="flex cursor-pointer items-center gap-3 rounded-md px-2 py-2 hover:bg-muted/50"
                      >
                        <Checkbox
                          checked={columna.seleccionada}
                          disabled={columna.bloqueada}
                          onCheckedChange={(valor) =>
                            cambiarSeleccion(columna.campo, valor === true)
                          }
                        />
                        <span className="text-sm">
                          {columna.tipo_libre
                            ? columna.titulo || "Campo libre"
                            : (titulos[columna.campo] ?? columna.campo)}
                        </span>
                        {columna.bloqueada && (
                          <span className="ml-auto text-xs text-muted-foreground">
                            Obligatoria
                          </span>
                        )}
                      </label>
                    ))}
                  </div>
                </section>
                <section className="space-y-2">
                  <h3 className="text-sm font-semibold">Orden de columnas</h3>
                  <p className="text-xs text-muted-foreground">
                    Aparecen en el orden en que las seleccionas. Puedes subirlas
                    o bajarlas.
                  </p>
                  {seleccionadas.length === 0 ? (
                    <div className="flex min-h-40 items-center justify-center rounded-lg border border-dashed p-5 text-center text-sm text-muted-foreground">
                      Aún no hay columnas seleccionadas.
                    </div>
                  ) : (
                    <div className="space-y-2">
                      {seleccionadas.map((columna, indice) => (
                        <div
                          key={columna.campo}
                          className="space-y-3 rounded-lg border p-3"
                        >
                          <div className="flex items-center gap-2">
                            <span className="flex size-7 shrink-0 items-center justify-center rounded-md bg-muted text-xs font-semibold">
                              {indice + 1}
                            </span>
                            <span className="min-w-0 flex-1 truncate text-sm font-medium">
                              {columna.tipo_libre
                                ? columna.titulo || "Campo libre"
                                : columna.campo}
                            </span>
                            <Button
                              type="button"
                              variant="outline"
                              size="sm"
                              aria-label={`Subir ${columna.campo}`}
                              disabled={indice === 0}
                              onClick={() => mover(columna.campo, -1)}
                            >
                              ↑
                            </Button>
                            <Button
                              type="button"
                              variant="outline"
                              size="sm"
                              aria-label={`Bajar ${columna.campo}`}
                              disabled={indice === seleccionadas.length - 1}
                              onClick={() => mover(columna.campo, 1)}
                            >
                              ↓
                            </Button>
                          </div>
                          <div className="space-y-1">
                            <Label htmlFor={`titulo-${columna.campo}`}>
                              Encabezado Excel
                            </Label>
                            <Input
                              id={`titulo-${columna.campo}`}
                              value={columna.titulo}
                              onChange={(e) =>
                                actualizar(columna.campo, {
                                  titulo: e.target.value,
                                })
                              }
                            />
                          </div>
                          {columna.tipo_libre ? (
                            <div className="space-y-1">
                              <Label htmlFor={`tipo-${columna.campo}`}>
                                Tipo de dato
                              </Label>
                              <select
                                id={`tipo-${columna.campo}`}
                                className="h-9 w-full rounded-md border bg-background px-3 text-sm"
                                value={columna.tipo_libre}
                                onChange={(e) =>
                                  actualizar(columna.campo, {
                                    tipo_libre: e.target.value as TipoLibre,
                                  })
                                }
                              >
                                <option value="texto">Texto</option>
                                <option value="hora">Hora</option>
                                <option value="fecha">Fecha</option>
                                <option value="numero">Número</option>
                              </select>
                            </div>
                          ) : (
                            <div className="space-y-1">
                              <Label htmlFor={`validacion-${columna.campo}`}>
                                Validación
                              </Label>
                              <select
                                id={`validacion-${columna.campo}`}
                                className="h-9 w-full rounded-md border bg-background px-3 text-sm"
                                value={columna.validacion}
                                onChange={(e) =>
                                  actualizar(columna.campo, {
                                    validacion: e.target.value as Regla,
                                  })
                                }
                              >
                                <option value="ninguna">
                                  Sin validación adicional
                                </option>
                                <option value="texto">Texto</option>
                                <option value="numerico">Numérico</option>
                                <option value="rut">RUT chileno</option>
                                <option value="fecha">Fecha</option>
                                <option value="hora">Hora</option>
                                {modelo.tipo === "persistente" &&
                                  !["origen", "destino"].includes(
                                    columna.campo
                                  ) && (
                                    <option value="nomina">
                                      Igual al valor de la nómina
                                    </option>
                                  )}
                                <option value="exacto">
                                  Igual a un valor fijo
                                </option>
                              </select>
                            </div>
                          )}
                          {columna.validacion === "exacto" && (
                            <Input
                              aria-label={`Valor exacto para ${columna.campo}`}
                              placeholder="Valor permitido"
                              value={columna.valor_exacto}
                              onChange={(e) =>
                                actualizar(columna.campo, {
                                  valor_exacto: e.target.value,
                                })
                              }
                            />
                          )}
                          {columna.requerido && (
                            <p className="text-xs text-muted-foreground">
                              Requerido en el modelo
                            </p>
                          )}
                        </div>
                      ))}
                    </div>
                  )}
                </section>
              </div>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-sm text-muted-foreground">
                  {seleccionadas.length} columnas seleccionadas
                </span>
                <Button
                  variant="outline"
                  type="button"
                  onClick={() => setVistaPrevia((v) => !v)}
                >
                  {vistaPrevia ? "Ocultar vista previa" : "Vista previa"}
                </Button>
              </div>
              {vistaPrevia && (
                <div className="overflow-x-auto rounded-md border">
                  <table className="min-w-full border-collapse text-sm">
                    <thead>
                      <tr>
                        {seleccionadas.map((c) => (
                          <th
                            key={c.campo}
                            className="border-r bg-emerald-800 px-4 py-3 text-left font-semibold whitespace-nowrap text-white"
                          >
                            {c.titulo}
                          </th>
                        ))}
                      </tr>
                    </thead>
                    <tbody>
                      <tr>
                        {seleccionadas.map((c) => (
                          <td
                            key={c.campo}
                            className="border-r px-4 py-3 text-muted-foreground"
                          >
                            —
                          </td>
                        ))}
                      </tr>
                    </tbody>
                  </table>
                </div>
              )}
            </>
          )}
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            Cerrar
          </Button>
          <Button
            onClick={guardar}
            disabled={
              !modelo || cargando || guardando || seleccionadas.length === 0
            }
          >
            {guardando ? "Generando..." : "Generar borrador"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
