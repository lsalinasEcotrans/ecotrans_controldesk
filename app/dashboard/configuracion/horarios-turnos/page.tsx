"use client"

import { useState, type FormEvent } from "react"
import useSWR from "swr"
import { Clock, FloppyDisk, CircleNotch } from "@phosphor-icons/react"
import { useUser } from "@/components/user-provider"
import { ChildrenLoader } from "@/components/children-loader"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Badge } from "@/components/ui/badge"
import { notify } from "@/lib/toast"

type Version = {
  id: number
  vigente_desde: string
  manana: string
  tarde: string
  noche: string
}
type Catalogo = { versiones: Version[]; fecha_minima: string }
const URL = "/api/configuracion/horarios-turnos"

async function consultar(url: string, payload?: unknown) {
  const res = await fetch(
    url,
    payload === undefined
      ? { cache: "no-store" }
      : {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        }
  )
  const data = await res.json()
  if (!res.ok)
    throw new Error(
      res.status >= 500
        ? "No se pudo consultar el catálogo de horarios. Intenta nuevamente."
        : typeof data.detail === "string"
          ? data.detail
          : "Revisa la configuración de horarios"
    )
  return data
}

export default function Page() {
  const { hasPermiso } = useUser()
  const { data, error, isLoading, mutate } = useSWR<Catalogo>(URL, consultar)
  const [guardando, setGuardando] = useState(false)
  const puedeEjecutar = hasPermiso("configuracion.horarios-turnos", "EJECUTAR")
  if (isLoading) return <ChildrenLoader title="horarios de turnos" />
  if (!data)
    return (
      <div className="space-y-3 p-6">
        <p role="alert">{error?.message}</p>
        <Button onClick={() => mutate()}>Reintentar</Button>
      </div>
    )
  const ultima = data.versiones[0]

  async function guardar(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!puedeEjecutar || guardando) return
    const valores = Object.fromEntries(new FormData(event.currentTarget))
    setGuardando(true)
    try {
      await consultar(URL, valores)
      notify.success("Cambio de horarios programado")
      await Promise.allSettled([mutate()])
    } catch (e) {
      notify.error(e instanceof Error ? e.message : "No se pudo guardar")
    } finally {
      setGuardando(false)
    }
  }

  return (
    <main className="space-y-5 p-4 sm:p-6">
      <header>
        <h1 className="text-2xl font-semibold">Horarios de turnos</h1>
        <p className="text-sm text-muted-foreground">
          Configuración de las tres franjas operacionales de Locución.
        </p>
      </header>
      {puedeEjecutar && (
        <form
          key={ultima.id}
          onSubmit={guardar}
          className="space-y-4 rounded-xl border bg-card p-5"
        >
          <h2 className="flex items-center gap-2 font-semibold">
            <Clock /> Programar nuevos horarios
          </h2>
          <p className="text-sm text-muted-foreground">
            El término de cada turno corresponde al inicio del siguiente.
            Programa los cambios con al menos dos días calendario de
            anticipación para conservar los horarios del turno nocturno.
          </p>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <div className="space-y-2">
              <Label htmlFor="vigente_desde">Desde</Label>
              <Input
                id="vigente_desde"
                name="vigente_desde"
                type="date"
                min={data.fecha_minima}
                defaultValue={data.fecha_minima}
                required
                disabled={guardando}
              />
            </div>
            {(
              [
                { key: "manana", label: "Mañana" },
                { key: "tarde", label: "Tarde" },
                { key: "noche", label: "Noche" },
              ] as const
            ).map((c) => (
              <div key={c.key} className="space-y-2">
                <Label htmlFor={c.key}>Inicio {c.label.toLowerCase()}</Label>
                <Input
                  id={c.key}
                  name={c.key}
                  type="time"
                  defaultValue={ultima[c.key]}
                  required
                  disabled={guardando}
                />
              </div>
            ))}
          </div>
          <div className="flex justify-end">
            <Button type="submit" disabled={guardando}>
              {guardando ? (
                <CircleNotch className="animate-spin" />
              ) : (
                <FloppyDisk />
              )}{" "}
              Guardar horarios
            </Button>
          </div>
        </form>
      )}
      <section className="space-y-3 rounded-xl border bg-card p-5">
        <h2 className="font-semibold">Versiones de horarios</h2>
        <div className="overflow-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b text-left text-muted-foreground">
                <th className="py-2">Vigente desde</th>
                <th>Mañana</th>
                <th>Tarde</th>
                <th>Noche</th>
              </tr>
            </thead>
            <tbody>
              {data.versiones.map((v) => (
                <tr key={v.id} className="border-b last:border-0">
                  <td className="py-3">
                    <Badge variant="outline">{v.vigente_desde}</Badge>
                  </td>
                  <td>{v.manana}</td>
                  <td>{v.tarde}</td>
                  <td>{v.noche}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </main>
  )
}
