"use client"

import * as React from "react"
import { format } from "date-fns"
import { ChartBar, FileText } from "@phosphor-icons/react"

import {
  BarChart,
  Bar,
  LabelList,
  XAxis,
  YAxis,
  Tooltip,
  Legend,
  ResponsiveContainer,
  CartesianGrid,
} from "recharts"

import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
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

import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"

import { DatePicker } from "@/components/ui/date-picker"

import { useMetricas } from "./hooks/use-metricas"
import { ReporteCorreosImprimible } from "./reporte-correos-imprimible"
import { ReportLoader } from "@/components/report-loader"

const BUZONES = [
  { value: "todos", label: "Todos los buzones" },
  { value: "rtxchile@ecotranschile.cl", label: "RTX Chile" },
  { value: "angloamerican@ecotranschile.cl", label: "Anglo American" },
  { value: "hualpen@ecotranschile.cl", label: "Hualpén" },
]

// ─── Detalle de un buzón (reutilizable)
function DetalleBuzon({ metricas }: { metricas: any }) {
  const dataBarras = [
    ...(metricas.tramos ?? []).map((t: any) => ({
      label: `${t.dia} ${t.desde}–${t.fecha_fin && t.fecha_fin !== t.dia ? t.fecha_fin + " " : ""}${t.hasta}`,
      entrada: t.entrada,
      salida: t.salida,
    })),
  ]

  const correosEntrada = metricas.correos_entrada ?? []
  const correosSalida = metricas.correos_salida ?? []
  return (
    <div className="flex flex-col gap-6">
      {/* Cards */}
      <div className="grid grid-cols-2 gap-4 md:grid-cols-3">
        <Card>
          <CardHeader>
            <CardDescription>Correos recibidos</CardDescription>
            <CardTitle className="text-3xl">
              {metricas.total_rango?.entrada ?? 0}
            </CardTitle>
          </CardHeader>
        </Card>

        <Card>
          <CardHeader>
            <CardDescription>Correos enviados</CardDescription>
            <CardTitle className="text-3xl">
              {metricas.total_rango?.salida ?? 0}
            </CardTitle>
          </CardHeader>
        </Card>

        <Card>
          <CardHeader>
            <CardDescription>Total de correos</CardDescription>
            <CardTitle className="text-3xl">
              {(metricas.total_rango?.entrada ?? 0) +
                (metricas.total_rango?.salida ?? 0)}
            </CardTitle>
          </CardHeader>
        </Card>
      </div>

      {/* Tramos */}

      <Card>
        <CardHeader>
          <CardTitle>Tramos del rango</CardTitle>
          <CardDescription>Correos individuales por tramo</CardDescription>
        </CardHeader>

        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Día</TableHead>
                <TableHead>Desde</TableHead>
                <TableHead>Hasta</TableHead>
                <TableHead className="text-right">Entrada</TableHead>
                <TableHead className="text-right">Salida</TableHead>
                <TableHead className="text-right">Total</TableHead>
              </TableRow>
            </TableHeader>

            <TableBody>
              {(metricas.tramos ?? []).map((t: any, i: number) => (
                <TableRow key={i}>
                  <TableCell>{t.dia}</TableCell>
                  <TableCell>{t.desde}</TableCell>
                  <TableCell>
                    {t.fecha_fin && t.fecha_fin !== t.dia
                      ? `${t.fecha_fin} ${t.hasta}`
                      : t.hasta}
                  </TableCell>
                  <TableCell className="text-right">{t.entrada}</TableCell>
                  <TableCell className="text-right">{t.salida}</TableCell>
                  <TableCell className="text-right">{t.total}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      {/* Gráfico rango vs día */}

      <Card>
        <CardHeader>
          <CardTitle>Volumen de correos por período</CardTitle>

          <CardDescription>
            Correos recibidos y enviados en los períodos seleccionados
          </CardDescription>
        </CardHeader>

        <CardContent>
          <ResponsiveContainer width="100%" height={320}>
            <BarChart
              data={dataBarras}
              margin={{ top: 24, right: 16, left: 0, bottom: 12 }}
            >
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis dataKey="label" tick={{ fontSize: 11 }} />
              <YAxis
                allowDecimals={false}
                domain={[0, (max: number) => Math.max(1, Math.ceil(max * 1.2))]}
              />
              <Tooltip />
              <Legend />
              <Bar
                dataKey="entrada"
                fill="#3b82f6"
                name="Correos recibidos"
                isAnimationActive={false}
              >
                <LabelList
                  dataKey="entrada"
                  position="top"
                  fontSize={12}
                  fontWeight={600}
                  fill="currentColor"
                />
              </Bar>
              <Bar
                dataKey="salida"
                fill="#f59e0b"
                name="Correos enviados"
                isAnimationActive={false}
              >
                <LabelList
                  dataKey="salida"
                  position="top"
                  fontSize={12}
                  fontWeight={600}
                  fill="currentColor"
                />
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </CardContent>
      </Card>

      {/* Auditoría */}

      <Card>
        <CardHeader>
          <CardTitle>Auditoría de correos</CardTitle>

          <CardDescription>
            Detalle operativo de mensajes (listado limitado; los totales
            incluyen todos los mensajes contabilizados)
          </CardDescription>
        </CardHeader>

        <CardContent className="flex flex-col gap-6">
          <div>
            <h4 className="mb-2 text-sm font-medium">
              Entrada ({correosEntrada.length})
            </h4>

            <div className="max-h-64 overflow-auto rounded border">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Fecha/Hora</TableHead>
                    <TableHead>Asunto</TableHead>
                    <TableHead>Remitente</TableHead>
                  </TableRow>
                </TableHeader>

                <TableBody>
                  {correosEntrada.map((c: any, i: number) => (
                    <TableRow key={i}>
                      <TableCell className="text-xs">
                        {new Date(c.fecha).toLocaleString("es-CL")}
                      </TableCell>
                      <TableCell className="text-xs">{c.asunto}</TableCell>
                      <TableCell className="text-xs">{c.remitente}</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          </div>

          <div>
            <h4 className="mb-2 text-sm font-medium">
              Salida ({correosSalida.length})
            </h4>

            <div className="max-h-64 overflow-auto rounded border">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Fecha/Hora</TableHead>
                    <TableHead>Asunto</TableHead>
                    <TableHead>Destinatario</TableHead>
                  </TableRow>
                </TableHeader>

                <TableBody>
                  {correosSalida.map((c: any, i: number) => (
                    <TableRow key={i}>
                      <TableCell className="text-xs">
                        {new Date(c.fecha).toLocaleString("es-CL")}
                      </TableCell>
                      <TableCell className="text-xs">{c.asunto}</TableCell>
                      <TableCell className="text-xs">
                        {c.destinatario ?? c.remitente ?? "—"}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}

export default function CorreosPage() {
  const [buzon, setBuzon] = React.useState(BUZONES[0].value)
  const [fechaDesde, setFechaDesde] = React.useState("")
  const [fechaHasta, setFechaHasta] = React.useState("")
  const [horaDesde, setHoraDesde] = React.useState("")
  const [horaHasta, setHoraHasta] = React.useState("")
  const [params, setParams] = React.useState<any>(null)
  const [buzonDetalle, setBuzonDetalle] = React.useState<string>("")
  const [mounted, setMounted] = React.useState(false)
  const [verInforme, setVerInforme] = React.useState(false)

  React.useEffect(() => {
    setMounted(true)
  }, [])

  const { metricas: metricasBase, isLoading, error } = useMetricas(params)
  const metricas: any = metricasBase
  const consultar = () => {
    if (!fechaDesde || !fechaHasta) return

    setParams({
      buzon,

      fecha_desde: fechaDesde,

      fecha_hasta: fechaHasta,

      ...(horaDesde ? { hora_desde: horaDesde } : {}),

      ...(horaHasta ? { hora_hasta: horaHasta } : {}),
    })
  }

  const esTodos = metricas?.modo === "todos"
  const buzonesOk = esTodos
    ? Object.entries(metricas.buzones)

        .filter(([, r]: [string, any]) => !r?.error)

        .map(([b]) => b)
    : []

  React.useEffect(() => {
    if (esTodos && buzonesOk.length > 0 && !buzonDetalle) {
      setBuzonDetalle(buzonesOk[0])
    }
  }, [esTodos, buzonesOk, buzonDetalle])

  const dataBuzones = esTodos
    ? Object.entries(metricas.buzones)
        .filter(([, r]: [string, any]) => !r?.error)
        .map(([b, r]: [string, any]) => ({
          label: BUZONES.find((x) => x.value === b)?.label ?? b,

          entrada: r?.total_rango?.entrada ?? 0,

          salida: r?.total_rango?.salida ?? 0,
        }))
    : []

  const labelBuzon =
    BUZONES.find((b) => b.value === buzon)?.label ?? "Todos los buzones"

  if (verInforme && metricas && params) {
    return (
      <ReporteCorreosImprimible
        metricas={metricas}
        params={params}
        labelBuzon={
          BUZONES.find((b) => b.value === params.buzon)?.label ?? params.buzon
        }
        onVolver={() => setVerInforme(false)}
      />
    )
  }

  return (
    <div className="space-y-6 p-6">
      {/* Encabezado con botón imprimir */}

      <div className="flex items-center justify-between print:hidden">
        <div>
          <h1 className="text-2xl font-semibold">Reportería de correos</h1>

          <p className="text-sm text-muted-foreground">
            Métricas de entrada y salida por buzón y rango horario
          </p>
        </div>

        <Button
          variant="outline"
          disabled={!metricas || isLoading}
          onClick={() => setVerInforme(true)}
        >
          <FileText /> Ver informe completo / PDF
        </Button>
      </div>

      {/* Encabezado para impresión */}

      <div className="hidden print:block">
        <h1 className="text-xl font-semibold">Reportería de correos</h1>

        <p className="text-sm">
          Buzón: <strong>{labelBuzon}</strong>
        </p>

        <p className="text-sm">
          Rango: {params?.fecha_desde ?? "—"} {params?.hora_desde ?? ""} →{" "}
          {params?.fecha_hasta ?? "—"} {params?.hora_hasta ?? ""}
        </p>

        <p className="text-xs text-muted-foreground">
          Generado: {mounted ? new Date().toLocaleString("es-CL") : "—"}
        </p>
      </div>

      {/* Filtros */}

      <Card className="print:hidden">
        <CardHeader>
          <CardTitle>Filtros</CardTitle>
        </CardHeader>

        <CardContent className="grid grid-cols-2 gap-4 md:grid-cols-5">
          <div className="flex flex-col gap-1.5">
            <Label>Buzón</Label>

            <Select
              value={buzon}

              onValueChange={(v) => setBuzon(v ?? BUZONES[0].value)}
            >
              <SelectTrigger>
                <SelectValue placeholder="Seleccionar buzón">
                  {labelBuzon}
                </SelectValue>
              </SelectTrigger>

              <SelectContent>
                {BUZONES.map((b) => (
                  <SelectItem key={b.value} value={b.value}>
                    {b.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="flex flex-col gap-1.5">
            <Label>Fecha desde</Label>

            <DatePicker
              date={fechaDesde ? new Date(fechaDesde + "T00:00:00") : undefined}
              setDate={(d) => setFechaDesde(d ? format(d, "yyyy-MM-dd") : "")}
            />
          </div>

          <div className="flex flex-col gap-1.5">
            <Label>Hora desde (opcional)</Label>

            <Input
              type="time"
              value={horaDesde}
              onChange={(e) => setHoraDesde(e.target.value)}
            />
          </div>

          <div className="flex flex-col gap-1.5">
            <Label>Fecha hasta</Label>

            <DatePicker
              date={fechaHasta ? new Date(fechaHasta + "T00:00:00") : undefined}
              setDate={(d) => setFechaHasta(d ? format(d, "yyyy-MM-dd") : "")}
            />
          </div>

          <div className="flex flex-col gap-1.5">
            <Label>Hora hasta (opcional)</Label>

            <Input
              type="time"
              value={horaHasta}
              onChange={(e) => setHoraHasta(e.target.value)}
            />
          </div>
        </CardContent>

        <div className="flex justify-end px-6 pb-6">
          <Button
            onClick={consultar}
            disabled={!fechaDesde || !fechaHasta || isLoading}
          >
            <ChartBar /> Consultar
          </Button>
        </div>
      </Card>

      {error && (
        <div className="rounded-md border border-destructive/40 bg-destructive/10 p-3 text-sm text-destructive print:hidden">
          {error.message}
        </div>
      )}

      {isLoading && <ReportLoader />}

      {/* MODO TODOS */}

      {metricas && esTodos && (
        <>
          {Object.values(metricas.buzones).some((r: any) => r?.error) && (
            <p className="text-sm text-amber-700">
              Consolidado parcial: uno o más buzones no pudieron consultarse.
            </p>
          )}
          <div className="grid grid-cols-3 gap-4">
            <Card>
              <CardHeader>
                <CardDescription>Correos recibidos</CardDescription>

                <CardTitle className="text-3xl">
                  {metricas.consolidado?.entrada ?? 0}
                </CardTitle>
              </CardHeader>
            </Card>

            <Card>
              <CardHeader>
                <CardDescription>Correos enviados</CardDescription>

                <CardTitle className="text-3xl">
                  {metricas.consolidado?.salida ?? 0}
                </CardTitle>
              </CardHeader>
            </Card>

            <Card>
              <CardHeader>
                <CardDescription>Total de correos</CardDescription>

                <CardTitle className="text-3xl">
                  {(metricas.consolidado?.entrada ?? 0) +
                    (metricas.consolidado?.salida ?? 0)}
                </CardTitle>
              </CardHeader>
            </Card>
          </div>

          <Card>
            <CardHeader>
              <CardTitle>Totales por buzón</CardTitle>
            </CardHeader>

            <CardContent>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Buzón</TableHead>
                    <TableHead className="text-right">
                      Correos recibidos
                    </TableHead>
                    <TableHead className="text-right">
                      Correos enviados
                    </TableHead>
                    <TableHead className="text-right">
                      Total de correos
                    </TableHead>
                    <TableHead>Estado</TableHead>
                  </TableRow>
                </TableHeader>

                <TableBody>
                  {Object.entries(metricas.buzones).map(
                    ([b, r]: [string, any]) => (
                      <TableRow key={b}>
                        <TableCell className="font-mono text-xs">{b}</TableCell>
                        <TableCell className="text-right">
                          {r?.total_rango?.entrada ?? "—"}
                        </TableCell>
                        <TableCell className="text-right">
                          {r?.total_rango?.salida ?? "—"}
                        </TableCell>
                        <TableCell className="text-right">
                          {r?.error
                            ? "—"
                            : (r?.total_rango?.entrada ?? 0) +
                              (r?.total_rango?.salida ?? 0)}
                        </TableCell>
                        <TableCell>
                          {r?.error ? (
                            <span className="text-xs text-destructive">
                              {r.error}
                            </span>
                          ) : (
                            <span className="text-xs text-emerald-600">OK</span>
                          )}
                        </TableCell>
                      </TableRow>
                    )
                  )}
                </TableBody>
              </Table>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Comparación por buzón</CardTitle>
            </CardHeader>

            <CardContent>
              <ResponsiveContainer width="100%" height={320}>
                <BarChart
                  data={dataBuzones}
                  margin={{ top: 24, right: 16, left: 0, bottom: 12 }}
                >
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis dataKey="label" tick={{ fontSize: 11 }} />
                  <YAxis
                    allowDecimals={false}
                    domain={[
                      0,
                      (max: number) => Math.max(1, Math.ceil(max * 1.2)),
                    ]}
                  />
                  <Tooltip />
                  <Legend />
                  <Bar
                    dataKey="entrada"
                    fill="#3b82f6"
                    name="Correos recibidos"
                    isAnimationActive={false}
                  >
                    <LabelList
                      dataKey="entrada"
                      position="top"
                      fontSize={12}
                      fontWeight={600}
                      fill="currentColor"
                    />
                  </Bar>

                  <Bar
                    dataKey="salida"
                    fill="#f59e0b"
                    name="Correos enviados"
                    isAnimationActive={false}
                  >
                    <LabelList
                      dataKey="salida"
                      position="top"
                      fontSize={12}
                      fontWeight={600}
                      fill="currentColor"
                    />
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </CardContent>
          </Card>

          {buzonesOk.length > 0 && (
            <Card>
              <CardHeader>
                <CardTitle>Detalle por buzón</CardTitle>

                <CardDescription>
                  Selecciona un buzón para ver su desglose completo
                </CardDescription>
              </CardHeader>

              <CardContent className="flex flex-col gap-4">
                <div className="flex flex-col gap-1.5 md:w-72 print:hidden">
                  <Label>Buzón</Label>

                  <Select
                    value={buzonDetalle}

                    onValueChange={(v) => setBuzonDetalle(v ?? buzonesOk[0])}
                  >
                    <SelectTrigger>
                      <SelectValue>
                        {BUZONES.find((b) => b.value === buzonDetalle)?.label ??
                          buzonDetalle}
                      </SelectValue>
                    </SelectTrigger>

                    <SelectContent>
                      {buzonesOk.map((b) => (
                        <SelectItem key={b} value={b}>
                          {BUZONES.find((x) => x.value === b)?.label ?? b}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                {buzonDetalle && metricas.buzones[buzonDetalle] && (
                  <DetalleBuzon metricas={metricas.buzones[buzonDetalle]} />
                )}
              </CardContent>
            </Card>
          )}
        </>
      )}

      {/* MODO UN BUZÓN */}

      {metricas && !esTodos && <DetalleBuzon metricas={metricas} />}
    </div>
  )
}
