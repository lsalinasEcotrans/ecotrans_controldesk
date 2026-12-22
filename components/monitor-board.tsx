// components/monitor-board.tsx
"use client"

import { useEffect, useState, useRef } from "react"
import { SpinnerGapIcon } from "@phosphor-icons/react"

type Booking = {
  id: number
  docketNumber: number | null
  passengerName: string
  telephoneNumber: string
  extraPhones: string[]
  pickupDueTime: string
  pickupAddress: string
  pickupNote: string
  destinationAddress: string
  flightNumber: string
  passengers: number
  customerName: string
  isImportant: boolean
  hasVehicle: boolean
  isActive: boolean
}

type Props = {
  permiso?: string | null
  apiKey?: string | null
  variante?: "tv" | "dashboard"
}

export function MonitorBoard({
  permiso,
  apiKey,
  variante = "dashboard",
}: Props) {
  const [bookings, setBookings] = useState<Booking[]>([])
  const [now, setNow] = useState(new Date())
  const [mounted, setMounted] = useState(false)
  const [audioActivo, setAudioActivo] = useState(false)
  const [hayAlerta, setHayAlerta] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [loading, setLoading] = useState(true)
  const [refreshing, setRefreshing] = useState(false)
  const [lastUpdated, setLastUpdated] = useState<Date | null>(null)
  const [cantidadAlertas, setCantidadAlertas] = useState(0)

  const audioRef = useRef<HTMLAudioElement | null>(null)
  const hayAlertaRef = useRef(false)

  const isTv = variante === "tv"

  // ─── Montaje ───
  useEffect(() => {
    setMounted(true)
  }, [])

  // ─── Reloj (cada segundo) ───
  useEffect(() => {
    const t = setInterval(() => setNow(new Date()), 1000)
    return () => clearInterval(t)
  }, [])

  // ─── Consulta a Autocab cada 30 segundos ───
  useEffect(() => {
    const fetchBookings = async (isRefresh = false) => {
      // Si la pestaña está oculta, no hacer fetch
      if (document.visibilityState === "hidden") return

      if (isRefresh) setRefreshing(true)

      try {
        const url = `/api/monitor/bookings${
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
          if (res.status === 401 || res.status === 403) {
            setError(
              "Acceso al monitor no autorizado. Revisa la configuración del televisor."
            )
          } else {
            setError(
              `No se pudieron consultar los servicios pendientes (HTTP ${res.status}).`
            )
          }
          return
        }

        const data = await res.json()

        setBookings(data.bookings || [])
        setLastUpdated(new Date())
        setError(null)
      } catch {
        setError("No se pudo conectar con ControlDesk.")
      } finally {
        setLoading(false)
        setRefreshing(false)
      }
    }

    fetchBookings()

    const t = setInterval(() => fetchBookings(true), 30000)

    // Refrescar cuando la pestaña vuelve a estar visible
    const handleVisibility = () => {
      if (document.visibilityState === "visible") {
        fetchBookings(true)
      }
    }
    document.addEventListener("visibilitychange", handleVisibility)

    return () => {
      clearInterval(t)
      document.removeEventListener("visibilitychange", handleVisibility)
    }
  }, [permiso, apiKey, isTv])

  // ─── Detectar alertas (solo actualiza si cambia) ───
  useEffect(() => {
    const alertas = bookings.filter((b) => {
      const diff = (new Date(b.pickupDueTime).getTime() - now.getTime()) / 60000
      return diff <= 43 && diff > -15
    })

    const hay = alertas.length > 0
    const cant = alertas.length

    if (hay !== hayAlertaRef.current) {
      hayAlertaRef.current = hay
      setHayAlerta(hay)
    }
    if (cant !== cantidadAlertas) {
      setCantidadAlertas(cant)
    }
  }, [bookings, now, cantidadAlertas])

  // ─── Control de audio (se reinicia cuando cambia la cantidad) ───
  useEffect(() => {
    if (!audioActivo || !hayAlerta) {
      if (audioRef.current) {
        audioRef.current.pause()
        audioRef.current.currentTime = 0
      }
      return
    }

    if (audioRef.current) {
      audioRef.current.currentTime = 0
      audioRef.current.play().catch(() => {})
    }

    const t = setInterval(() => {
      if (audioRef.current) {
        audioRef.current.currentTime = 0
        audioRef.current.play().catch(() => {})
      }
    }, 20000)

    return () => clearInterval(t)
  }, [audioActivo, hayAlerta, cantidadAlertas])

  // ─── Clasificación de servicios ───
  const calcularEstado = (b: Booking) => {
    const diff = (new Date(b.pickupDueTime).getTime() - now.getTime()) / 60000

    if (diff <= 15 && diff > -15) {
      return {
        tipo: "critico",
        label: "CRÍTICO",
        color: "border-red-500",
        badge: "bg-red-600 text-white",
        texto: "text-red-600",
        fondo: "bg-red-50",
      }
    }

    if (diff <= 43 && diff > -15) {
      return {
        tipo: "alerta",
        label: "ALERTA",
        color: "border-amber-400",
        badge: "bg-amber-400 text-amber-950",
        texto: "text-amber-700",
        fondo: "bg-amber-50",
      }
    }

    return {
      tipo: "normal",
      label: "EN TIEMPO",
      color: "border-[#6C9E3C]",
      badge: "bg-[#6C9E3C] text-white",
      texto: "text-[#56852D]",
      fondo: "bg-green-50",
    }
  }

  // ─── Resumen operacional ───
  const resumen = {
    critico: bookings.filter((b) => calcularEstado(b).tipo === "critico")
      .length,
    alerta: bookings.filter((b) => calcularEstado(b).tipo === "alerta").length,
    normal: bookings.filter((b) => calcularEstado(b).tipo === "normal").length,
    asignados: bookings.filter((b) => b.hasVehicle).length,
  }

  // ─── Formatos ───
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

  const formatHora = (value: string) => {
    const d = new Date(value)
    return d.toLocaleTimeString("es-CL", {
      hour: "2-digit",
      minute: "2-digit",
      hour12: false,
    })
  }

  const formatFechaHora = (value: string) => {
    const d = new Date(value)
    return d.toLocaleDateString("es-CL", {
      day: "2-digit",
      month: "2-digit",
    })
  }

  const formatTiempo = (value: string) => {
    const diff = Math.floor((new Date(value).getTime() - now.getTime()) / 60000)
    if (diff > 0) return `EN ${diff} MIN`
    if (diff === 0) return "AHORA"
    return `HACE ${Math.abs(diff)} MIN`
  }

  // ─── Loader ───
  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-100">
        <div className="flex flex-col items-center gap-5">
          <div className="relative">
            <div className="size-20 animate-pulse rounded-full bg-[#6C9E3C]/15" />
            <SpinnerGapIcon className="absolute inset-0 m-auto size-14 animate-spin text-[#6C9E3C]" />
          </div>

          <div className="text-center">
            <p className="text-2xl font-bold text-slate-800">
              Monitor de despacho
            </p>
            <p className="mt-2 text-sm text-slate-500">
              Conectando con Autocab...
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
      {/* ENCABEZADO */}
      <header className="mb-6 flex flex-wrap items-center justify-between gap-5 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
        <div>
          <div className="flex items-center gap-3">
            <div className="size-3 rounded-full bg-[#6C9E3C] shadow-[0_0_10px_#6C9E3C]" />
            <span className="text-sm font-bold tracking-[0.2em] text-[#6C9E3C]">
              ECOTRANS · OPERACIONES
            </span>
          </div>

          <h1 className="mt-2 text-3xl font-black tracking-tight lg:text-4xl">
            Monitor de despacho
          </h1>

          <p className="mt-1 text-sm text-slate-500">
            {bookings.length} servicios pendientes
            {refreshing && (
              <span className="ml-3 inline-flex items-center gap-1 text-[#6C9E3C]">
                <SpinnerGapIcon className="size-3 animate-spin" />
                Actualizando
              </span>
            )}
          </p>
        </div>

        <div className="flex items-center gap-5">
          <div className="text-right">
            <div className="font-mono text-4xl font-bold tracking-wider text-slate-800 lg:text-5xl">
              {ahora}
            </div>
            <p className="text-sm text-slate-500 capitalize">{fecha}</p>
          </div>

          <button
            onClick={() => setAudioActivo((v) => !v)}
            className={`rounded-xl border px-5 py-3 font-bold transition ${
              audioActivo
                ? "border-[#6C9E3C] bg-green-50 text-[#56852D]"
                : "border-slate-200 bg-slate-100 text-slate-600"
            }`}
          >
            {audioActivo ? "🔊 AUDIO ENCENDIDO" : "🔇 AUDIO APAGADO"}
          </button>
        </div>
      </header>

      {/* ERROR */}
      {error && (
        <div className="mb-5 flex items-center gap-3 rounded-xl border border-red-200 bg-red-50 p-4 text-red-700">
          <span className="text-xl">⚠</span>
          <div>
            <p className="font-bold">Problema de conexión</p>
            <p className="text-sm">{error}. Se intentará nuevamente.</p>
          </div>
        </div>
      )}

      {/* LISTADO */}
      <section>
        <div className="mb-4 flex items-center justify-between">
          <h2 className="text-sm font-bold tracking-[0.15em] text-slate-500">
            SERVICIOS PENDIENTES
          </h2>
          <span className="text-xs text-slate-400">
            Información de despacho
          </span>
        </div>

        {bookings.length === 0 ? (
          <div className="flex min-h-64 flex-col items-center justify-center rounded-2xl border border-slate-200 bg-white shadow-sm">
            <span className="text-5xl text-[#6C9E3C]">✓</span>
            <p className="mt-4 text-2xl font-bold text-slate-800">
              Sin servicios pendientes
            </p>
            <p className="mt-2 text-slate-500">
              No hay servicios para mostrar actualmente
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-4 2xl:grid-cols-2">
            {bookings.map((b) => {
              const estado = calcularEstado(b)

              return (
                <article
                  key={b.id}
                  className={`relative overflow-hidden rounded-xl border border-l-[7px] border-slate-200 ${estado.color} bg-white shadow-sm transition-shadow hover:shadow-md`}
                >
                  <div className="flex min-h-44">
                    {/* INFORMACIÓN DEL SERVICIO */}
                    <div className="min-w-0 flex-1 p-4 lg:p-5">
                      <div className="mb-3 flex flex-wrap items-center gap-2">
                        <span className="rounded-md bg-slate-800 px-3 py-1 font-mono text-sm font-bold text-white">
                          #{b.id ?? b.id}
                        </span>
                        <span
                          className={`rounded-md px-3 py-1 text-xs font-black ${estado.badge}`}
                        >
                          {estado.label}
                        </span>
                        {b.isImportant && (
                          <span className="rounded-md bg-amber-100 px-2 py-1 text-xs font-bold text-amber-800">
                            ★ IMPORTANTE
                          </span>
                        )}
                        {b.isActive && (
                          <span className="rounded-md bg-blue-100 px-2 py-1 text-xs font-bold text-blue-800">
                            ACTIVO
                          </span>
                        )}
                      </div>

                      <h3 className="truncate text-xl font-black text-slate-800 lg:text-2xl">
                        {b.passengerName}
                      </h3>

                      <p className="mt-1 text-sm text-slate-500">
                        {b.customerName} · {b.passengers} pasajeros
                      </p>

                      <div className="mt-4 space-y-2">
                        <p className="flex gap-2 text-sm text-slate-700">
                          <span>📍</span>
                          <span className="min-w-0">
                            <strong className="text-slate-500">
                              RECOGIDA:
                            </strong>{" "}
                            {b.pickupAddress}
                          </span>
                        </p>

                        {b.pickupNote && (
                          <p className="pl-7 text-xs text-amber-700 italic">
                            {b.pickupNote}
                          </p>
                        )}

                        <p className="flex gap-2 text-sm text-slate-600">
                          <span>🏁</span>
                          <span className="min-w-0 truncate">
                            <strong className="text-slate-500">DESTINO:</strong>{" "}
                            {b.destinationAddress}
                          </span>
                        </p>
                      </div>

                      <div className="mt-4 flex flex-wrap gap-x-4 gap-y-2 text-xs text-slate-500">
                        <span>☎ {b.telephoneNumber}</span>
                        {b.flightNumber && <span>✈ {b.flightNumber}</span>}
                        {b.extraPhones.length > 0 && (
                          <span>+{b.extraPhones.length} teléfonos</span>
                        )}
                      </div>
                    </div>

                    {/* HORA DE RECOGIDA */}
                    <div
                      className={`flex w-32 shrink-0 flex-col items-center justify-center border-l border-slate-200 px-2 lg:w-40 ${estado.fondo}`}
                    >
                      <span className="text-[10px] font-bold tracking-widest text-slate-500">
                        RECOGIDA
                      </span>
                      <span className="mt-2 font-mono text-3xl font-black text-slate-800 lg:text-4xl">
                        {formatHora(b.pickupDueTime)}
                      </span>
                      <span className="mt-1 text-xs text-slate-500">
                        {formatFechaHora(b.pickupDueTime)}
                      </span>
                      <div
                        className={`mt-4 text-center font-mono text-sm font-black lg:text-base ${estado.texto} ${
                          estado.tipo === "critico" ? "animate-pulse" : ""
                        }`}
                      >
                        {formatTiempo(b.pickupDueTime)}
                      </div>
                    </div>
                  </div>
                </article>
              )
            })}
          </div>
        )}
      </section>

      {/* PIE */}
      <footer className="mt-6 flex flex-wrap items-center justify-between gap-3 border-t border-slate-200 pt-4 text-xs text-slate-500">
        <span className="font-semibold text-[#6C9E3C]">
          ECOTRANS · MONITOR OPERACIONAL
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
          <span className="size-2 rounded-full bg-[#6C9E3C]" />
          Actualización automática cada 30 segundos
        </span>
      </footer>

      <audio ref={audioRef} src="/sonidos/alerta-ServPendientes.wav" />
    </div>
  )
}
