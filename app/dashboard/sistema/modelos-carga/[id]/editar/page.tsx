"use client"

import * as React from "react"
import { useParams, useRouter } from "next/navigation"
import useSWR from "swr"
import { ArrowLeft } from "@phosphor-icons/react"

import { ChildrenLoader } from "@/components/children-loader"
import { Button } from "@/components/ui/button"
import ModeloCargaForm from "../../components/modelo-carga-form"
import type { ModeloCargaFormValue } from "../../components/modelo-carga-form"

async function fetcher(url: string) {
  const res = await fetch(url, { cache: "no-store" })
  if (!res.ok) {
    const err = await res.json().catch(() => ({}))
    throw new Error(err.detail || "Error al cargar")
  }
  return res.json()
}

export default function EditarModeloPage() {
  const params = useParams()
  const router = useRouter()
  const id = Number(params.id)
  const { data: nombreModelo } = useSWR<string>(
    ["nombre-modelo-carga", id],
    null
  )

  const { data, error, isLoading } = useSWR(
    id ? `/api/sistema/modelos-carga/${id}` : null,
    fetcher
  )

  if (isLoading) {
    return (
      <ChildrenLoader
        title={nombreModelo ?? "modelo de carga"}
        description="Estamos preparando el formulario de edición."
      />
    )
  }

  if (error || !data) {
    return (
      <div className="p-8 text-sm text-destructive">
        {error?.message || "Modelo no encontrado"}
      </div>
    )
  }

  const modelo: ModeloCargaFormValue = {
    id: data.id,
    nombre: data.nombre,
    descripcion: data.descripcion,
    tipo: data.tipo,
    convenio_id: data.convenio_id,
    convenio_nombre: data.convenio_nombre,
    convenio_account_code: data.convenio_account_code,
    activo: !!data.activo,
    campos: data.campos ?? {},
  }

  return (
    <div>
      <div className="mx-auto flex w-full max-w-5xl items-center gap-3 px-6 pt-8">
        <Button
          variant="outline"
          className="w-fit gap-2"
          onClick={() => router.push(`/dashboard/sistema/modelos-carga/${id}`)}
        >
          <ArrowLeft />

          <span className="text-sm text-muted-foreground">
            Volver al detalle
          </span>
        </Button>
      </div>
      <ModeloCargaForm modelo={modelo} />
    </div>
  )
}
