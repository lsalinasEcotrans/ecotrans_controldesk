"use client"

import * as React from "react"
import { useRouter } from "next/navigation"
import { Plus } from "@phosphor-icons/react"

import { Button } from "@/components/ui/button"
import { useUser } from "@/components/user-provider"
import { useModelosCarga } from "./hooks/use-modelos-carga"
import ModelosCargaTable from "./components/modelos-carga-table"
import ModelosCargaFilters from "./components/modelos-carga-filters"

export default function ModelosCargaPage() {
  const router = useRouter()
  const { hasPermiso } = useUser()

  const [q, setQ] = React.useState("")
  const [tipo, setTipo] = React.useState("")
  const [activo, setActivo] = React.useState("")

  const { modelos, isLoading, mutate } = useModelosCarga({
    q: q || undefined,
    tipo: tipo || undefined,
    activo: activo === "" ? undefined : activo === "true",
  })

  const puedeCrear = hasPermiso("sistema.modelos-carga", "EJECUTAR")

  return (
    <div className="mx-auto flex w-full max-w-6xl flex-col gap-6 py-8">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-semibold">Modelos de carga</h1>
          <p className="text-sm text-muted-foreground">
            Configuraciones reutilizables para los procesos de carga masiva
          </p>
        </div>
        {puedeCrear && (
          <Button
            onClick={() =>
              router.push("/dashboard/sistema/modelos-carga/nuevo")
            }
          >
            <Plus /> Nuevo modelo
          </Button>
        )}
      </div>

      <ModelosCargaFilters
        q={q}
        tipo={tipo}
        activo={activo}
        onChange={(next) => {
          if (next.q !== undefined) setQ(next.q)
          if (next.tipo !== undefined) setTipo(next.tipo)
          if (next.activo !== undefined) setActivo(next.activo)
        }}
      />

      <ModelosCargaTable
        modelos={modelos}
        isLoading={isLoading}
        onVer={(m) => router.push(`/dashboard/sistema/modelos-carga/${m.id}`)}
        onEditar={(m) =>
          router.push(`/dashboard/sistema/modelos-carga/${m.id}/editar`)
        }
        onMutate={() => mutate()}
      />
    </div>
  )
}
