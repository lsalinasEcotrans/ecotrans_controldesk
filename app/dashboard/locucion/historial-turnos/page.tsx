"use client"
import Link from "next/link"
import { useState } from "react"
import { format } from "date-fns"
import { DatePicker } from "@/components/ui/date-picker"
import { CaretLeft, CaretRight, Eye } from "@phosphor-icons/react"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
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
import { useRouter } from "next/navigation"
import { useHistorial } from "../libro-novedades/hooks/use-entregas"
import { ESTADOS_TURNO } from "../libro-novedades/entrega-types"
import { dia, hora } from "../libro-novedades/turnos-types"

const inicial = {
  desde: "",
  hasta: "",
  horario_id: "",
  estado: "",
  operador: "",
  convenio: "",
}
const HORARIOS = { "1": "Mañana", "2": "Tarde", "3": "Noche" }
const LIMIT = 25
const RUTA = "/dashboard/locucion/historial-turnos"

export default function Page() {
  const router = useRouter()
  const [filtros, setFiltros] = useState(inicial)
  const [pagina, setPagina] = useState(0)
  const params = new URLSearchParams({
    limit: String(LIMIT),
    offset: String(pagina * LIMIT),
  })
  for (const [k, v] of Object.entries(filtros)) if (v) params.set(k, v)
  const { data, error, isLoading, mutate } = useHistorial(params.toString())
  function cambiar(k: keyof typeof inicial, v: string) {
    setFiltros((f) => ({ ...f, [k]: v }))
    setPagina(0)
  }
  return (
    <main className="space-y-5 p-4 sm:p-6">
      <header className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold">Historial de turnos</h1>
          <p className="text-sm text-muted-foreground">
            Consulta de aperturas, entregas y continuidad operacional.
          </p>
        </div>
        <Badge variant="outline">{data?.total ?? 0} turnos</Badge>
      </header>
      <section className="space-y-3 rounded-xl border bg-card p-4">
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {(
            [
              { key: "desde", label: "Fecha desde", type: "date" },
              { key: "hasta", label: "Fecha hasta", type: "date" },
              { key: "operador", label: "Operador", type: "text" },
              { key: "convenio", label: "Convenio", type: "text" },
            ] as const
          ).map((f) => (
            <div className="space-y-1" key={f.key}>
              <Label htmlFor={f.type === "text" ? f.key : undefined}>
                {f.label}
              </Label>
              {f.type === "date" ? (
                <DatePicker
                  date={
                    filtros[f.key]
                      ? new Date(filtros[f.key] + "T00:00:00")
                      : undefined
                  }
                  setDate={(d) =>
                    cambiar(f.key, d ? format(d, "yyyy-MM-dd") : "")
                  }
                  placeholder={f.label}
                />
              ) : (
                <Input
                  id={f.key}
                  value={filtros[f.key]}
                  onChange={(e) => cambiar(f.key, e.target.value)}
                />
              )}
            </div>
          ))}
          {(
            [
              {
                key: "horario_id",
                label: "Turno",
                opciones: Object.entries(HORARIOS),
              },
              {
                key: "estado",
                label: "Estado",
                opciones: Object.entries(ESTADOS_TURNO),
              },
            ] as const
          ).map((f) => (
            <div className="space-y-1" key={f.key}>
              <Label>{f.label}</Label>
              <Select
                value={filtros[f.key] || "todos"}
                onValueChange={(v) =>
                  cambiar(f.key, v === "todos" ? "" : (v ?? ""))
                }
              >
                <SelectTrigger className="w-full" aria-label={f.label}>
                  <SelectValue>
                    {f.opciones.find(([k]) => k === filtros[f.key])?.[1] ??
                      "Todos"}
                  </SelectValue>
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="todos">Todos</SelectItem>
                  {f.opciones.map(([k, v]) => (
                    <SelectItem key={k} value={k}>
                      {v}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          ))}
        </div>
        <div className="flex justify-end">
          <Button
            variant="outline"
            onClick={() => {
              setFiltros(inicial)
              setPagina(0)
            }}
          >
            Limpiar filtros
          </Button>
        </div>
      </section>
      {isLoading ? (
        <ChildrenLoader title="historial de turnos" />
      ) : error ? (
        <section className="space-y-2 rounded-xl border p-4">
          <p role="alert">{error.message}</p>
          <Button variant="outline" onClick={() => mutate()}>
            Reintentar
          </Button>
        </section>
      ) : (
        <>
          <section className="overflow-hidden rounded-xl border bg-card">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="border-b bg-muted/20 text-muted-foreground">
                  <tr>
                    <th className="p-3">Fecha operacional</th>
                    <th className="p-3">Turno</th>
                    <th className="p-3">Horario</th>
                    <th className="p-3">Estado</th>
                    <th className="p-3">Responsables</th>
                    <th className="p-3 text-center">Operadores</th>
                    <th className="p-3 text-center">Novedades</th>
                    <th className="p-3 text-center">Pendientes</th>
                    <th className="p-3 text-center">Recepción</th>
                  </tr>
                </thead>
                <tbody>
                  {data?.turnos.map((t) => (
                    <ContextMenu key={t.id}>
                      <ContextMenuTrigger
                        render={<tr />}
                        className="border-b last:border-0 hover:bg-muted/30"
                      >
                        <td className="p-3 whitespace-nowrap">
                          <Link
                            href={`${RUTA}/${t.id}`}
                            className="font-medium hover:underline"
                          >
                            {dia(t.fecha_operacional)}
                          </Link>
                        </td>
                        <td className="p-3">{t.nombre}</td>
                        <td className="p-3 whitespace-nowrap">
                          {hora(t.inicio_programado)}–
                          {hora(t.termino_programado)}
                        </td>
                        <td className="p-3">
                          <Badge
                            variant="outline"
                            className={
                              t.estado === "PENDIENTE_CIERRE"
                                ? "text-amber-600 dark:text-amber-400"
                                : t.estado === "FINALIZADO"
                                  ? "text-emerald-600 dark:text-emerald-400"
                                  : ""
                            }
                          >
                            {ESTADOS_TURNO[t.estado]}
                          </Badge>
                        </td>
                        <td className="p-3">
                          <p>Encargado · {t.encargado_nombre}</p>
                          <p className="text-xs text-muted-foreground">
                            Apertura · {t.iniciado_por_nombre}
                          </p>
                          {t.finalizado_por_nombre && (
                            <p className="text-xs text-muted-foreground">
                              Cierre · {t.finalizado_por_nombre}
                            </p>
                          )}
                        </td>
                        <td className="p-3 text-center tabular-nums">
                          {t.participantes}
                        </td>
                        <td className="p-3 text-center tabular-nums">
                          {t.novedades}
                        </td>
                        <td className="p-3 text-center tabular-nums">
                          {t.pendientes}
                        </td>
                        <td
                          className={`p-3 text-center tabular-nums ${t.recepciones_completadas === t.participantes ? "text-emerald-600 dark:text-emerald-400" : "text-amber-600 dark:text-amber-400"}`}
                        >
                          {t.requerimientos
                            ? `${t.recepciones_completadas}/${t.participantes}`
                            : "Sin requerimientos"}
                        </td>
                      </ContextMenuTrigger>
                      <ContextMenuContent>
                        <ContextMenuItem
                          onClick={() => router.push(`${RUTA}/${t.id}`)}
                        >
                          <Eye /> Ver detalle
                        </ContextMenuItem>
                      </ContextMenuContent>
                    </ContextMenu>
                  ))}
                </tbody>
              </table>
            </div>
            {!data?.turnos.length && (
              <p className="p-6 text-center text-sm text-muted-foreground">
                No hay turnos para estos filtros.
              </p>
            )}
          </section>
          <div className="flex items-center justify-between text-sm text-muted-foreground">
            <span>
              {data?.total ? Math.min(pagina * LIMIT + 1, data.total) : 0}–
              {Math.min((pagina + 1) * LIMIT, data?.total ?? 0)} de{" "}
              {data?.total ?? 0}
            </span>
            <div className="flex gap-2">
              <Button
                size="icon-sm"
                variant="outline"
                aria-label="Anterior"
                disabled={!pagina}
                onClick={() => setPagina((p) => p - 1)}
              >
                <CaretLeft />
              </Button>
              <Button
                size="icon-sm"
                variant="outline"
                aria-label="Siguiente"
                disabled={(pagina + 1) * LIMIT >= (data?.total ?? 0)}
                onClick={() => setPagina((p) => p + 1)}
              >
                <CaretRight />
              </Button>
            </div>
          </div>
        </>
      )}
    </main>
  )
}
