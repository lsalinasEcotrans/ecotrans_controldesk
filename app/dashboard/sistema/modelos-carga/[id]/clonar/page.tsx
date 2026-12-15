"use client"

import { useEffect } from "react"
import { useParams, usePathname, useRouter } from "next/navigation"
import { ChildrenLoader } from "@/components/children-loader"
import { useUser } from "@/components/user-provider"
import ModeloCargaForm, { type ModeloCargaFormValue } from "../../components/modelo-carga-form"
import { useModeloCarga } from "../../hooks/use-modelos-carga"

const RECURSO = "sistema.modelos-carga"

export default function ClonarModeloPage() {
  const { id } = useParams<{ id: string }>()
  const pathname = usePathname()
  const router = useRouter()
  const { hasPermiso, loading } = useUser()
  const puedeVer = hasPermiso(RECURSO, "VER")
  const puedeEjecutar = hasPermiso(RECURSO, "EJECUTAR")
  const { modelo, isLoading, error } = useModeloCarga(
    !loading && puedeVer && puedeEjecutar ? Number(id) : NaN
  )

  useEffect(() => {
    if (!loading && !puedeVer) {
      router.replace(`/dashboard/sin-acceso?from=${encodeURIComponent(pathname)}`)
    }
  }, [loading, puedeVer, pathname, router])

  if (loading || isLoading) return <ChildrenLoader />
  if (!puedeVer) return null
  if (!puedeEjecutar || error || !modelo) {
    return (
      <p role="alert" className="p-6 text-sm text-destructive">
        {!puedeEjecutar
          ? "Clonar modelos requiere el permiso EJECUTAR."
          : error?.message || "Modelo no encontrado."}
      </p>
    )
  }

  if (!("campos" in modelo) || !modelo.campos || typeof modelo.campos !== "object" || Array.isArray(modelo.campos)) {
    return <p role="alert" className="p-6 text-sm text-destructive">No se pudo cargar la configuración del modelo original.</p>
  }

  const borrador: ModeloCargaFormValue = {
    ...modelo,
    id: undefined,
    nombre: `${modelo.nombre.slice(0, 112)} (copia)`,
    activo: false,
    campos: modelo.campos as ModeloCargaFormValue["campos"],
  }

  return <ModeloCargaForm key={id} modelo={borrador} esClon />
}
