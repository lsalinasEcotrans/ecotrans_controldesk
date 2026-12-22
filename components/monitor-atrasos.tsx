// components/monitor-atrasos.tsx
"use client"

import { useEffect, useState } from "react"
import { SpinnerGapIcon, CarIcon, StarIcon } from "@phosphor-icons/react"

type Atraso = {
  id: number
  passengerName: string
  telephoneNumber: string
  extraPhones: string[]
  isImportant: boolean
  passengers: number
  customerName: string
  pickupDueTime: string
  bookedAtTime: string | null
  pickupAddress: string
  destinationAddress: string
  dispatched: {
    vehicleId: number
    driverId: number
    dispatchedAtTime: string | null
    estimatedPickupTime: string | null
    vehicleArrivedAtTime: string | null
    callStatus: string | null
    dispatchSource: string | null
  }
  vehicle: {
    callsign: string | null
  }
  driver: {
    callsign: string | null
  }
  anticipacionMin: number | null
  esServicioMomento: boolean
  atrasoEta: number | null
  atrasoDespacho: number | null
  atrasoReal: number | null
  atrasoMostrar: number | null
  despachoTardio: boolean
  estado:
    | "a_tiempo"
    | "riesgo"
    | "atraso_movil"
    | "atraso_operacion"
    | "despacho_tardio"
    | "servicio_momento"
    | "en_punto"
    | "sin_eta"
  responsable: "MOVIL" | "OPERACION" | "DESCONOCIDO" | null
}

type Props = {
  permiso?: string | null
  apiKey?: string | null
  variante?: "tv" | "dashboard"
}

export function MonitorAtrasos({
  permiso,
  apiKey,
  variante = "dashboard",
}: Props) {
  const [items, setItems] = useState<Atraso[]>([])
  const [now, setNow] = useState(new Date())
  const [mounted, setMounted] = useState(false)
  const [loading, setLoading] = useState(true)
  const [refreshing, setRefreshing] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [lastUpdated, setLastUpdated] = useState<Date | null>(null)

  const isTv = variante === "tv"

  useEffect(() => {
    setMounted(true)
  }, [])

  useEffect(() => {
    const t = setInterval(() => setNow(new Date()), 1000)
    return () => clearInterval(t)
  }, [])

  useEffect(() => {
    const fetchAtrasos = async (isRefresh = false) => {
      if (document.visibilityState === "hidden") return
      if (isRefresh) setRefreshing(true)

      try {
        const url = `/api/monitor/atrasos${
          permiso ? `?permiso=${encodeURIComponent(permiso)}` : ""
        }`
        const headers: Record<string, string> = {
          "Content-Type": "application/json",
        }
        if (isTv) headers["x-monitor-view"] = "tv"
        if (apiKey) headers["x-api-key"] = apiKey

        const res = await fetch(url, {
          method: "POST",
          headers,
          body: JSON.stringify({}),
          cache: "no-store",
        })

        if (!res.ok) {
          const data = await res.json().catch(() => ({}))
          throw new Error(data.detail || "Error al conectar con Autocab")
        }

        const data = await res.json()
        setItems(data.bookings || [])
        setLastUpdated(new Date())
        setError(null)
      } catch (e: any) {
        setError(e.message || "Error de red")
      } finally {
        setLoading(false)
        setRefreshing(false)
      }
    }

    fetchAtrasos()
    const t = setInterval(() => fetchAtrasos(true), 30000)

    const handleVisibility = () => {
      if (document.visibilityState === "visible") fetchAtrasos(true)
    }
    document.addEventListener("visibilitychange", handleVisibility)

    return () => {
      clearInterval(t)
      document.removeEventListener("visibilitychange", handleVisibility)
    }
  }, [permiso, apiKey, isTv])

  const calcularEstado = (item: Atraso) => {
    switch (item.estado) {
      case "atraso_movil":
        return {
          label: "ATRASADO",
          color: "border-red-500",
          badge: "bg-red-600 text-white",
          texto: "text-red-600",
          fondo: "bg-red-50",
        }
      case "atraso_operacion":
        return {
          label: "ATRASADO",
          color: "border-orange-500",
          badge: "bg-orange-500 text-white",
          texto: "text-orange-700",
          fondo: "bg-orange-50",
        }
      case "servicio_momento":
        return {
          label: "MOMENTO",
          color: "border-violet-500",
          badge: "bg-violet-600 text-white",
          texto: "text-violet-700",
          fondo: "bg-violet-50",
        }
      case "sin_eta":
        return {
          label: "SIN ETA",
          color: "border-slate-400",
          badge: "bg-slate-600 text-white",
          texto: "text-slate-600",
          fondo: "bg-slate-50",
        }
      default:
        return {
          label: "DESCONOCIDO",
          color: "border-slate-300",
          badge: "bg-slate-400 text-white",
          texto: "text-slate-500",
          fondo: "bg-slate-50",
        }
    }
  }

  const ahora = mounted
    ? now.toLocaleTimeString("es-CL", {
        hour12: false,
        hour: "2-digit",
        minute: "2-digit",
        second: "2-digit",
      })
    : "--:--:--"

  const fecha = mounted
    ? now.toLocaleDateString("es-CL", {
        weekday: "long",
        day: "numeric",
        month: "long",
      })
    : ""

  const formatHora = (value: string | null) => {
    if (!value) return "--:--"
    return new Date(value).toLocaleTimeString("es-CL", {
      hour: "2-digit",
      minute: "2-digit",
      hour12: false,
    })
  }

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-100">
        <div className="flex flex-col items-center gap-5">
          <div className="relative">
            <div className="size-20 animate-pulse rounded-full bg-red-500/10" />
            <SpinnerGapIcon className="absolute inset-0 m-auto size-14 animate-spin text-red-500" />
          </div>
          <div className="text-center">
            <p className="text-2xl font-bold text-slate-800">
              Monitor de atrasos
            </p>
            <p className="mt-2 text-sm text-slate-500">
              Consultando despachos en Autocab...
            </p>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div
      className={
        isTv
          ? "min-h-screen bg-slate-100 p-5 text-slate-800 lg:p-8"
          : "min-h-screen bg-slate-100 p-6 text-slate-800"
      }
    >
      <header className="mb-6 flex flex-wrap items-center justify-between gap-5 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
        <div>
          <div className="flex items-center gap-3">
            <div className="size-3 rounded-full bg-red-500 shadow-[0_0_10px_#ef4444]" />
            <span className="text-sm font-bold tracking-[0.2em] text-red-600">
              ECOTRANS · MONITOR DE ATRASOS
            </span>
          </div>
          <h1 className="mt-2 text-3xl font-black tracking-tight lg:text-4xl">
            Control de despachos
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            {items.length} servicios en seguimiento
            {refreshing && (
              <span className="ml-3 inline-flex items-center gap-1 text-red-500">
                <SpinnerGapIcon className="size-3 animate-spin" />
                Actualizando
              </span>
            )}
          </p>
        </div>

        <div className="text-right">
          <div className="font-mono text-4xl font-bold tracking-wider text-slate-800 lg:text-5xl">
            {ahora}
          </div>
          <p className="text-sm text-slate-500 capitalize">{fecha}</p>
        </div>
      </header>

      {error && (
        <div className="mb-5 flex items-center gap-3 rounded-xl border border-red-200 bg-red-50 p-4 text-red-700">
          <span className="text-xl">⚠</span>
          <div>
            <p className="font-bold">Problema de conexión</p>
            <p className="text-sm">{error}. Se intentará nuevamente.</p>
          </div>
        </div>
      )}

      <section>
        <div className="mb-4 flex items-center justify-between">
          <h2 className="text-sm font-bold tracking-[0.15em] text-slate-500">
            SERVICIOS EN SEGUIMIENTO
          </h2>
          <span className="text-xs text-slate-400">
            Desaparecen al subir el pasajero
          </span>
        </div>

        {items.length === 0 ? (
          <div className="flex min-h-64 flex-col items-center justify-center rounded-2xl border border-slate-200 bg-white shadow-sm">
            <span className="text-5xl text-emerald-500">✓</span>
            <p className="mt-4 text-2xl font-bold text-slate-800">
              Sin servicios en seguimiento
            </p>
            <p className="mt-2 text-slate-500">
              No hay móviles despachados pendientes
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-4 2xl:grid-cols-2">
            {items.map((b) => {
              const estado = calcularEstado(b)
              const callsign = b.vehicle.callsign ?? b.driver.callsign ?? "—"
              const atrasoPositivo =
                b.atrasoMostrar !== null && b.atrasoMostrar > 0

              return (
                <article
                  key={b.id}
                  className={`relative overflow-hidden rounded-xl border border-l-[7px] ${estado.color} bg-white shadow-sm`}
                >
                  {/* ── Fila 2: pasajero + cliente ── */}
                  <div
                    className={`absolute top-0 right-0 rounded-bl-xl px-3 py-1 text-xs font-bold tracking-widest ${estado.badge}`}
                  >
                    {estado.label}
                  </div>

                  <div className="grid grid-cols-2 items-center gap-4 px-5 py-5">
                    {/* Columna izquierda: roles apilados */}
                    <div className="flex flex-col gap-1.5">
                      <h3 className="truncate text-3xl font-black text-slate-800">
                        {b.passengerName}
                      </h3>
                      <p className="text-base text-slate-500">
                        {b.customerName} · {b.passengers} pax
                      </p>
                    </div>

                    {/* Columna derecha: badge centrado */}
                    <div className="flex justify-center">
                      {b.isImportant && (
                        <span className="inline-flex items-center gap-1.5 rounded-md bg-amber-100 px-3 py-1.5 text-sm font-bold text-amber-800">
                          <StarIcon size={16} weight="fill" />
                          IMPORTANTE
                        </span>
                      )}
                    </div>
                  </div>

                  {/* ── Fila 3: tiempos ── */}
                  <div
                    className={`grid grid-cols-3 gap-2 border-t border-slate-200 px-5 py-3 ${estado.fondo}`}
                  >
                    <div className="text-center">
                      <p className="text-xs font-bold tracking-widest text-slate-500">
                        PROGRAMADA
                      </p>
                      <p className="font-mono text-2xl font-black text-slate-700">
                        {formatHora(b.pickupDueTime)}
                      </p>
                    </div>
                    <div className="text-center">
                      <p className="text-xs font-bold tracking-widest text-slate-500">
                        DESPACHO
                      </p>
                      <p className="font-mono text-2xl font-black text-slate-600">
                        {formatHora(b.dispatched.dispatchedAtTime)}
                      </p>
                    </div>
                    <div className="text-center">
                      <p className="text-xs font-bold tracking-widest text-slate-500">
                        {b.dispatched.vehicleArrivedAtTime ? "LLEGÓ" : "ETA"}
                      </p>
                      <p className="font-mono text-2xl font-black text-slate-800">
                        {formatHora(
                          b.dispatched.vehicleArrivedAtTime ??
                            b.dispatched.estimatedPickupTime
                        )}
                      </p>
                    </div>
                  </div>

                  {/* ── Fila: móvil + atraso ── */}
                  <div
                    className={`grid grid-cols-2 items-center gap-4 border-t border-slate-200 px-5 py-4 ${estado.fondo}`}
                  >
                    {/* Columna izquierda: móvil */}
                    <div className="text-center">
                      <p className="text-xs font-bold tracking-widest text-slate-500">
                        MÓVIL
                      </p>
                      <div className="flex items-center justify-center gap-2">
                        <CarIcon
                          className="size-10 shrink-0 text-slate-700"
                          weight="duotone"
                        />
                        <p className="font-mono text-4xl font-black text-slate-700">
                          {callsign}
                        </p>
                      </div>
                    </div>

                    {/* Columna derecha: atraso (solo si aplica) */}
                    <div className="text-center">
                      {atrasoPositivo ? (
                        <>
                          <p
                            className={`font-mono text-5xl font-black ${estado.texto}`}
                          >
                            +{b.atrasoMostrar}
                            <span className="ml-1 text-2xl">min</span>
                          </p>
                          <p className="text-xs font-bold tracking-widest text-slate-500">
                            DE ATRASO
                          </p>
                        </>
                      ) : (
                        <p className="text-sm text-slate-400">—</p>
                      )}
                    </div>
                  </div>
                </article>
              )
            })}
          </div>
        )}
      </section>

      <footer className="mt-6 flex flex-wrap items-center justify-between gap-3 border-t border-slate-200 pt-4 text-xs text-slate-500">
        <span className="font-semibold text-red-600">
          ECOTRANS · MONITOR DE ATRASOS
        </span>

        <span
          className={
            lastUpdated && now.getTime() - lastUpdated.getTime() > 60000
              ? "font-bold text-red-600"
              : ""
          }
        >
          Última consulta:{" "}
          {lastUpdated
            ? lastUpdated.toLocaleTimeString("es-CL", {
                hour12: false,
                hour: "2-digit",
                minute: "2-digit",
                second: "2-digit",
              })
            : "--:--:--"}
          {lastUpdated && now.getTime() - lastUpdated.getTime() > 60000 && (
            <span className="ml-2">⚠ DESACTUALIZADO</span>
          )}
        </span>

        <span className="flex items-center gap-2">
          <span className="size-2 rounded-full bg-red-500" />
          Actualización automática cada 30 segundos
        </span>
      </footer>
    </div>
  )
}
