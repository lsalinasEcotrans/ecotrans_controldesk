// components/tv-tabs.tsx (versión corregida)
"use client"

import { useEffect, useRef, useState } from "react"
import { MonitorBoard } from "./monitor-board"
import { MonitorAtrasos } from "./monitor-atrasos"

type Vista = "pendientes" | "atrasos"

const SEGUNDOS_ROTACION = 30

export function TvTabs() {
  const [vista, setVista] = useState<Vista>("pendientes")
  const [autoRotar, setAutoRotar] = useState(true)
  const [segundosRestantes, setSegundosRestantes] = useState(SEGUNDOS_ROTACION)

  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null)

  // ── Interval: solo baja el contador ──
  useEffect(() => {
    if (intervalRef.current) {
      clearInterval(intervalRef.current)
      intervalRef.current = null
    }

    if (!autoRotar) return

    setSegundosRestantes(SEGUNDOS_ROTACION)

    intervalRef.current = setInterval(() => {
      setSegundosRestantes((s) => {
        if (s <= 1) return 0
        return s - 1
      })
    }, 1000)

    return () => {
      if (intervalRef.current) {
        clearInterval(intervalRef.current)
        intervalRef.current = null
      }
    }
  }, [autoRotar])

  // ── Watch: cuando llega a 0, cambiar vista ──
  useEffect(() => {
    if (segundosRestantes === 0 && autoRotar) {
      setVista((v) => (v === "pendientes" ? "atrasos" : "pendientes"))
      setSegundosRestantes(SEGUNDOS_ROTACION)
    }
  }, [segundosRestantes, autoRotar])

  return (
    <div className="relative h-dvh w-full overflow-hidden">
      <div className="absolute top-3 left-1/2 z-50 flex -translate-x-1/2 items-center gap-1 rounded-full bg-black/80 px-2 py-1.5 shadow-lg backdrop-blur-md">
        <button
          onClick={() => {
            setVista("pendientes")
            setAutoRotar(false)
          }}
          className={`rounded-full px-4 py-1.5 text-sm font-bold transition ${
            vista === "pendientes"
              ? "bg-white text-black shadow"
              : "text-white hover:bg-white/20"
          }`}
        >
          📋 Pendientes
        </button>
        <button
          onClick={() => {
            setVista("atrasos")
            setAutoRotar(false)
          }}
          className={`rounded-full px-4 py-1.5 text-sm font-bold transition ${
            vista === "atrasos"
              ? "bg-white text-black shadow"
              : "text-white hover:bg-white/20"
          }`}
        >
          ⏱ Atrasos
        </button>
        <div className="mx-1 h-6 w-px bg-white/30" />
        <button
          onClick={() => setAutoRotar((v) => !v)}
          className={`flex items-center gap-2 rounded-full px-4 py-1.5 text-sm font-bold transition ${
            autoRotar
              ? "bg-emerald-500 text-white"
              : "text-white hover:bg-white/20"
          }`}
        >
          {autoRotar ? (
            <>
              <span>⏸</span>
              <span className="font-mono text-xs opacity-90">
                {segundosRestantes}s
              </span>
            </>
          ) : (
            <>
              <span>▶</span>
              <span>Auto</span>
            </>
          )}
        </button>
      </div>

      <div
        className={
          vista === "pendientes" ? "h-full w-full overflow-y-auto" : "hidden"
        }
      >
        <MonitorBoard variante="tv" />
      </div>
      <div
        className={
          vista === "atrasos" ? "h-full w-full overflow-y-auto" : "hidden"
        }
      >
        <MonitorAtrasos variante="tv" />
      </div>
    </div>
  )
}
