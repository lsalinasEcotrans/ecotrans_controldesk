"use client"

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
import { useCapabilities, type Capability } from "../hooks/use-catalogos"

type Props = {
  value: Capability | null
  onChange: (c: Capability | null) => void
  placeholder?: string
  disabled?: boolean
}

export default function CapabilityCombobox({
  value,
  onChange,
  placeholder = "Seleccionar atributo…",
  disabled,
}: Props) {
  const { capabilities, isLoading } = useCapabilities()
  const etiqueta = (item: Capability) => `${item.name} (${item.shortCode})`

  return (
    <Combobox
      items={capabilities}
      value={value}
      onValueChange={onChange}
      disabled={disabled}
      itemToStringLabel={etiqueta}
      isItemEqualToValue={(item, selected) => item.id === selected.id}
    >
      <ComboboxTrigger
        render={<Button variant="outline" />}
        className="h-10.5 w-full min-w-0 justify-between rounded-full bg-transparent px-4 font-normal"
      >
        <span className={value ? "truncate" : "truncate text-muted-foreground"}>
          {value ? etiqueta(value) : placeholder}
        </span>
      </ComboboxTrigger>
      <ComboboxContent className="min-w-0">
        <ComboboxInput
          showTrigger={false}
          aria-label="Buscar atributo"
          placeholder="Buscar por nombre o código…"
        />
        <ComboboxEmpty>
          {isLoading ? "Cargando…" : "Sin resultados"}
        </ComboboxEmpty>
        <ComboboxList>
          {(item: Capability) => (
            <ComboboxItem key={item.id} value={item}>
              <span className="truncate">{etiqueta(item)}</span>
            </ComboboxItem>
          )}
        </ComboboxList>
      </ComboboxContent>
    </Combobox>
  )
}
