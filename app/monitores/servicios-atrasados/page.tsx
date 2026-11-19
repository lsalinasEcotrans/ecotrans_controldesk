// app/monitores/atrasos/page.tsx
"use client"

import { Suspense } from "react"
import { useSearchParams } from "next/navigation"
import { MonitorAtrasos } from "@/components/monitor-atrasos"

function MonitorContent() {
  const params = useSearchParams()
  const permiso = params.get("permiso")
  return <MonitorAtrasos permiso={permiso} variante="dashboard" />
}

export default function AtrasosPage() {
  return (
    <Suspense fallback={<div className="p-6">Cargando monitor...</div>}>
      <MonitorContent />
    </Suspense>
  )
}
