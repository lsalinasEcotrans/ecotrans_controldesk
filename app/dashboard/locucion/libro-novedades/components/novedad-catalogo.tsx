"use client"
import { useState } from "react"
import { Button } from "@/components/ui/button"
import {
  Combobox,
  ComboboxContent,
  ComboboxEmpty,
  ComboboxInput,
  ComboboxItem,
  ComboboxList,
  ComboboxTrigger,
} from "@/components/ui/combobox"
import { Badge } from "@/components/ui/badge"
import { X } from "@phosphor-icons/react"
import { useCatalogo } from "../hooks/use-novedades"
import type { CatalogoItem } from "../novedades-types"

type Props = {
  recurso: "convenios" | "moviles" | "conductores"
  seleccion: CatalogoItem[]
  onChange: (items: CatalogoItem[]) => void
  disabled?: boolean
  multiple?: boolean
  puedeConsultar: boolean
}

export default function NovedadCatalogo({
  recurso,
  seleccion,
  onChange,
  disabled,
  multiple,
  puedeConsultar,
}: Props) {
  const [activado, setActivado] = useState(false)
  const { data, error, isLoading, mutate } = useCatalogo(
    recurso,
    activado && puedeConsultar
  )
  const etiqueta = (item: CatalogoItem) =>
    item.codigo && item.codigo !== item.nombre
      ? `${item.codigo} — ${item.nombre}`
      : item.nombre
  const items = (data ?? []).filter(
    (i) => !multiple || !seleccion.some((s) => s.id === i.id)
  )
  return (
    <div className="space-y-2">
      {!puedeConsultar ? (
        <p className="text-xs text-muted-foreground">
          Requiere sesión activa de Autocab.
        </p>
      ) : !activado ? (
        <Button
          type="button"
          variant="outline"
          className="w-full justify-start font-normal"
          disabled={disabled}
          onClick={() => setActivado(true)}
        >
          Buscar {recurso}
        </Button>
      ) : (
        <Combobox
          items={items}
          value={multiple ? null : (seleccion[0] ?? null)}
          disabled={disabled}
          onValueChange={(item) => {
            if (item) onChange(multiple ? [...seleccion, item] : [item])
            else if (!multiple) onChange([])
          }}
          itemToStringLabel={etiqueta}
          isItemEqualToValue={(item, selected) => item.id === selected.id}
        >
          <ComboboxTrigger
            render={<Button type="button" variant="outline" />}
            className="w-full justify-between font-normal"
          >
            <span className="truncate">
              {!multiple && seleccion[0]
                ? etiqueta(seleccion[0])
                : `Seleccionar ${recurso}`}
            </span>
          </ComboboxTrigger>
          <ComboboxContent>
            <ComboboxInput
              showTrigger={false}
              aria-label={`Buscar ${recurso}`}
              placeholder="Buscar por nombre o código…"
            />
            <ComboboxEmpty>
              {isLoading
                ? "Cargando…"
                : error
                  ? "No se pudo consultar Autocab"
                  : "Sin resultados"}
            </ComboboxEmpty>
            <ComboboxList>
              {(item: CatalogoItem) => (
                <ComboboxItem key={item.id} value={item}>
                  <span className="truncate">{etiqueta(item)}</span>
                </ComboboxItem>
              )}
            </ComboboxList>
          </ComboboxContent>
        </Combobox>
      )}
      {error && (
        <p className="text-xs text-destructive">
          No se pudo obtener {recurso}.{" "}
          <button type="button" className="underline" onClick={() => mutate()}>
            Reintentar
          </button>
        </p>
      )}
      {!!seleccion.length && (
        <div className="flex flex-wrap gap-2">
          {seleccion.map((item) => (
            <Badge key={item.id} variant="secondary">
              {etiqueta(item)}
              <button
                type="button"
                disabled={disabled}
                aria-label={`Quitar ${etiqueta(item)}`}
                onClick={() =>
                  onChange(seleccion.filter((s) => s.id !== item.id))
                }
              >
                <X />
              </button>
            </Badge>
          ))}
        </div>
      )}
    </div>
  )
}
