"use client"

import { useParams } from "next/navigation"
import { ResumenServicios } from "../../../components/resumen-servicios"

export default function ResumenServiciosPage() {
  const { modeloId, cargaId } = useParams<{
    modeloId: string
    cargaId: string
  }>()
  return (
    <ResumenServicios
      key={`${modeloId}-${cargaId}`}
      modeloId={modeloId}
      cargaId={cargaId}
    />
  )
}
