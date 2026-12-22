"use client"

import { useState } from "react"
import { Checkbox } from "@/components/ui/checkbox"
import { Input } from "@/components/ui/input"
import { ChildrenLoader } from "@/components/children-loader"
import { useOperadores } from "../hooks/use-turno-actual"

type Props = {
  seleccionados: number[]
  onChange: (ids: number[]) => void
  obligatorio?: number
  excluir?: number[]
  disabled?: boolean
}

export default function SeleccionarOperadores({
  seleccionados,
  onChange,
  obligatorio,
  excluir = [],
  disabled,
}: Props) {
  const [busqueda, setBusqueda] = useState("")
  const { data, error, isLoading } = useOperadores(true)
  if (isLoading) return <ChildrenLoader title="operadores" />
  if (error)
    return (
      <p role="alert" className="text-sm text-destructive">
        {error.message}
      </p>
    )
  const visibles = (data ?? []).filter(
    (o) =>
      !excluir.includes(o.id) &&
      o.nombre
        .toLocaleLowerCase("es-CL")
        .includes(busqueda.toLocaleLowerCase("es-CL"))
  )
  return (
    <div className="space-y-3">
      <Input
        placeholder="Buscar operador…"
        aria-label="Buscar operador"
        value={busqueda}
        onChange={(e) => setBusqueda(e.target.value)}
      />
      <div className="max-h-56 divide-y overflow-y-auto rounded-lg border">
        {visibles.map((o) => (
          <label
            key={o.id}
            className="flex cursor-pointer items-center gap-3 p-3 text-sm"
          >
            <Checkbox
              checked={seleccionados.includes(o.id)}
              disabled={disabled || o.id === obligatorio}
              onCheckedChange={(checked) =>
                onChange(
                  checked
                    ? [...seleccionados, o.id]
                    : seleccionados.filter((id) => id !== o.id)
                )
              }
            />
            <span>
              {o.nombre}
              {o.id === obligatorio && " (tú)"}
            </span>
          </label>
        ))}
        {!visibles.length && (
          <p className="p-3 text-sm text-muted-foreground">
            Sin operadores disponibles.
          </p>
        )}
      </div>
      <p className="text-xs text-muted-foreground">
        {seleccionados.length} operadores seleccionados
      </p>
    </div>
  )
}
