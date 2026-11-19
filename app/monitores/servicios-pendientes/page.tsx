// app/dashboard/monitores/servicios-pendientes/page.tsx
"use client"

import { useSearchParams } from "next/navigation"
import { Suspense } from "react"
import { MonitorBoard } from "@/components/monitor-board"

function MonitorContent() {
  const params = useSearchParams()
  const permiso = params.get("permiso")
  return <MonitorBoard permiso={permiso} variante="dashboard" />
}

export default function ServiciosPendientesPage() {
  return (
    <Suspense fallback={<div className="p-6">Cargando monitor...</div>}>
      <MonitorContent />
    </Suspense>
  )
}
