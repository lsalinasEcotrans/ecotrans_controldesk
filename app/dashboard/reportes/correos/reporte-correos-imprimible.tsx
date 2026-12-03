"use client"
import * as React from "react"
import {
  Bar,
  LabelList,
  BarChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts"
import { ArrowLeft, Printer } from "@phosphor-icons/react"
import { Button } from "@/components/ui/button"
type Datos = Record<string, any>
type Props = {
  metricas: Datos
  params: Datos
  labelBuzon: string
  onVolver: () => void
}
const BUZONES: Record<string, string> = {
  "rtxchile@ecotranschile.cl": "RTX Chile",
  "angloamerican@ecotranschile.cl": "Anglo American",
  "hualpen@ecotranschile.cl": "Hualpén",
}
const n = (v: unknown) => (v == null ? "—" : Number(v).toLocaleString("es-CL"))
const nombre = (email: string) => BUZONES[email] ?? email
function GraficoBarras({ datos, titulo }: { datos: Datos[]; titulo: string }) {
  return (
    <section className="reporte-bloque rounded-lg border p-4">
      <h3 className="mb-4 text-base font-semibold">{titulo}</h3>
      {datos.length ? (
        <div className="h-90 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart
              data={datos}
              margin={{ top: 24, right: 20, left: 0, bottom: 48 }}
            >
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis
                dataKey="label"
                angle={-20}
                textAnchor="end"
                interval={0}
                height={75}
                tick={{ fontSize: 11 }}
              />
              <YAxis
                allowDecimals={false}
                domain={[0, (max: number) => Math.max(1, Math.ceil(max * 1.2))]}
              />
              <Tooltip />
              <Legend verticalAlign="top" />
              <Bar
                dataKey="entrada"
                name="Correos recibidos"
                fill="#2563eb"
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
                name="Correos enviados"
                fill="#d97706"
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
        </div>
      ) : (
        <p className="text-sm text-muted-foreground">
          Sin datos para graficar.
        </p>
      )}
    </section>
  )
}
function DetalleCompleto({
  nombreBuzon,
  datos,
}: {
  nombreBuzon: string
  datos: Datos
}) {
  const tramos = datos.tramos ?? []
  const recibidos = datos.total_rango?.entrada
  const enviados = datos.total_rango?.salida
  const totalCorreos =
    typeof recibidos === "number" && typeof enviados === "number"
      ? recibidos + enviados
      : null
  const barras = [
    ...tramos.map((t: Datos) => ({
      label: `${t.dia} ${t.desde}–${t.fecha_fin && t.fecha_fin !== t.dia ? t.fecha_fin + " " : ""}${t.hasta}`,
      entrada: t.entrada,
      salida: t.salida,
    })),
  ]
  return (
    <section className="reporte-seccion space-y-5">
      <h2 className="border-b pb-2 text-xl font-semibold">
        Detalle: {nombreBuzon}
      </h2>
      <div className="grid grid-cols-3 gap-3">
        {[
          ["Correos recibidos", recibidos],
          ["Correos enviados", enviados],
          ["Total de correos", totalCorreos],
        ].map(([label, valor], i) => (
          <div key={i} className="rounded-md border p-3">
            <div className="text-xs text-muted-foreground">{label}</div>
            <div className="mt-1 text-lg font-semibold">
              {typeof valor === "number" ? n(valor) : (valor ?? "—")}
            </div>
          </div>
        ))}
      </div>
      <GraficoBarras
        datos={barras}
        titulo="Volumen de correos por período seleccionado"
      />
      <section className="reporte-tabla">
        <h3 className="mb-2 font-semibold">
          Correos recibidos y enviados por tramo
        </h3>
        <table className="w-full border-collapse text-xs">
          <thead>
            <tr>
              <th>Día</th>
              <th>Desde</th>
              <th>Hasta</th>
              <th>Correos recibidos</th>
              <th>Correos enviados</th>
              <th>Total de correos</th>
            </tr>
          </thead>
          <tbody>
            {tramos.map((t: Datos, i: number) => (
              <tr key={i}>
                <td>{t.dia}</td>
                <td>{t.desde}</td>
                <td>
                  {t.fecha_fin && t.fecha_fin !== t.dia
                    ? `${t.fecha_fin} ${t.hasta}`
                    : t.hasta}
                </td>
                <td>{n(t.entrada)}</td>
                <td>{n(t.salida)}</td>
                <td>{n(t.total)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>
    </section>
  )
}
export function ReporteCorreosImprimible({
  metricas,
  params,
  labelBuzon,
  onVolver,
}: Props) {
  const todos = metricas.modo === "todos"
  const buzones: [string, Datos][] = todos
    ? Object.entries(metricas.buzones ?? {})
    : []
  const comparacion = buzones
    .filter(([, r]) => !r?.error)
    .map(([email, r]) => ({
      label: nombre(email),
      entrada: r?.total_rango?.entrada ?? 0,
      salida: r?.total_rango?.salida ?? 0,
    }))
  const consolidado = metricas.consolidado
  const totalCorreos =
    typeof consolidado?.total === "number"
      ? consolidado.total
      : typeof consolidado?.entrada === "number" &&
          typeof consolidado?.salida === "number"
        ? consolidado.entrada + consolidado.salida
        : null
  const hayErrores = buzones.some(([, r]) => r?.error)
  const [generado] = React.useState(() => new Date().toLocaleString("es-CL"))
  return (
    <div className="reporte-impresion space-y-6 bg-background p-5 text-foreground">
      <style jsx global>{`
        @page {
          size: A4 landscape;
          margin: 12mm;
        }
        @media print {
          body {
            -webkit-print-color-adjust: exact;
            print-color-adjust: exact;
          }
          body * {
            visibility: hidden !important;
          }
          .reporte-impresion,
          .reporte-impresion * {
            visibility: visible !important;
          }
          .reporte-impresion {
            position: absolute !important;
            inset: 0 auto auto 0;
            width: 100% !important;
            max-width: none !important;
            padding: 0 !important;
            margin: 0 !important;
            background: white !important;
            color: #111827 !important;
          }
          .reporte-impresion .reporte-acciones {
            display: none !important;
          }
          .reporte-impresion .reporte-seccion {
            break-inside: auto;
          }
          .reporte-impresion .reporte-bloque {
            break-inside: avoid;
          }
          .reporte-impresion .reporte-tabla {
            overflow: visible !important;
            max-height: none !important;
          }
          .reporte-impresion table {
            width: 100%;
            border-collapse: collapse;
          }
          .reporte-impresion thead {
            display: table-header-group;
          }
          .reporte-impresion tr {
            break-inside: avoid;
          }
          .reporte-impresion th,
          .reporte-impresion td {
            border: 1px solid #d1d5db;
            padding: 5px 7px;
          }
          .reporte-impresion th {
            background: #f3f4f6 !important;
          }
        }
        @media screen {
          .reporte-impresion th,
          .reporte-impresion td {
            border: 1px solid #e5e7eb;
            padding: 7px 9px;
          }
        }
      `}</style>
      <div className="reporte-acciones flex flex-wrap justify-between gap-3">
        <Button variant="outline" onClick={onVolver}>
          <ArrowLeft className="mr-2" /> Volver al dashboard
        </Button>
        <Button onClick={() => window.print()}>
          <Printer className="mr-2" /> Imprimir / Guardar como PDF
        </Button>
      </div>
      <header className="border-b pb-4">
        <p className="text-xs font-bold tracking-widest text-muted-foreground uppercase">
          Ecotrans Chile S.A.
        </p>
        <h1 className="mt-1 text-2xl font-bold">
          Informe ejecutivo de gestión de correos
        </h1>
        <p className="mt-2 text-sm">
          Buzón: <strong>{labelBuzon}</strong> · Período:{" "}
          <strong>
            {params?.fecha_desde ?? "—"} {params?.hora_desde ?? ""} al{" "}
            {params?.fecha_hasta ?? "—"} {params?.hora_hasta ?? ""}
          </strong>
        </p>
        <p className="text-xs text-muted-foreground">
          Generado: {generado} · Horario de Chile
        </p>
        <p className="mt-2 text-xs text-muted-foreground">
          Conteo de mensajes únicos por buzón y dirección, sin agrupar
          conversaciones. Alcance: bandeja de entrada y elementos enviados.
        </p>
      </header>
      {todos ? (
        <>
          <section className="space-y-4">
            <h2 className="text-xl font-semibold">Resumen consolidado</h2>
            {hayErrores && (
              <p className="text-sm font-medium text-amber-700">
                Atención: uno o más buzones no pudieron consultarse. El
                consolidado es parcial.
              </p>
            )}
            <div className="grid grid-cols-3 gap-3">
              {[
                ["Correos recibidos", consolidado?.entrada],
                ["Correos enviados", consolidado?.salida],
                ["Total de correos", totalCorreos],
              ].map(([label, valor], i) => (
                <div key={i} className="rounded-md border p-3">
                  <p className="text-xs text-muted-foreground">{label}</p>
                  <p className="text-2xl font-bold">{n(valor)}</p>
                </div>
              ))}
            </div>
            <GraficoBarras
              datos={comparacion}
              titulo="Comparación de correos recibidos y enviados por buzón"
            />
            <section className="reporte-tabla">
              <h3 className="mb-2 font-semibold">
                Actividad de correos por buzón
              </h3>
              <table className="w-full border-collapse text-xs">
                <thead>
                  <tr>
                    <th>Buzón</th>
                    <th>Correos recibidos</th>
                    <th>Correos enviados</th>
                    <th>Total de correos</th>
                    <th>Estado</th>
                  </tr>
                </thead>
                <tbody>
                  {buzones.map(([email, r]) => (
                    <tr key={email}>
                      <td>
                        {nombre(email)} ({email})
                      </td>
                      <td>{r?.error ? "—" : n(r?.total_rango?.entrada)}</td>
                      <td>{r?.error ? "—" : n(r?.total_rango?.salida)}</td>
                      <td>
                        {r?.error
                          ? "—"
                          : n(
                              (r?.total_rango?.entrada ?? 0) +
                                (r?.total_rango?.salida ?? 0)
                            )}
                      </td>
                      <td>{r?.error ? String(r.error) : "OK"}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </section>
          </section>
          {buzones.map(([email, datos]) =>
            datos?.error ? (
              <div key={email} className="reporte-seccion">
                <h2 className="text-xl font-semibold">{nombre(email)}</h2>
                <p>No disponible: {String(datos.error)}</p>
              </div>
            ) : (
              <DetalleCompleto
                key={email}
                nombreBuzon={nombre(email)}
                datos={datos}
              />
            )
          )}
        </>
      ) : (
        <DetalleCompleto nombreBuzon={labelBuzon} datos={metricas} />
      )}
    </div>
  )
}
