"use client"

import { useEffect } from "react"
import { useParams, usePathname, useRouter } from "next/navigation"
import { useUser } from "@/components/user-provider"
import { ChildrenLoader } from "@/components/children-loader"
import { PrepararServicios } from "../../components/preparar-servicios"

export default function ServiciosPage() {
  const { modeloId } = useParams<{ modeloId: string }>()
  const id = Number(modeloId)
  const pathname = usePathname()
  const router = useRouter()
  const { hasPermiso, user, loading } = useUser()
  const puedeVer = hasPermiso("cargas.gestion-cargas", "VER")
  const puedeEjecutar = hasPermiso("cargas.gestion-cargas", "EJECUTAR")

  useEffect(() => {
    if (!loading && !puedeVer) {
      router.replace(
        `/dashboard/sin-acceso?from=${encodeURIComponent(pathname)}`
      )
    }
  }, [loading, puedeVer, pathname, router])

  if (loading) return <ChildrenLoader title="preparación de servicios" />
  if (!puedeVer) return null
  if (!Number.isSafeInteger(id) || id <= 0)
    return (
      <p role="alert" className="p-6">
        Modelo inválido.
      </p>
    )
  return (
    <PrepararServicios
      key={id}
      modeloId={id}
      puedeEjecutar={puedeEjecutar}
      sesionExterna={user?.api_externa === true}
    />
  )
}
