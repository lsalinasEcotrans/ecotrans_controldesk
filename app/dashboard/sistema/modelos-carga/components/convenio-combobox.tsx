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
import { useConvenios, type Convenio } from "../hooks/use-catalogos"

type Props = {
  value: Convenio | null
  onChange: (c: Convenio | null) => void
  placeholder?: string
  disabled?: boolean
}

export default function ConvenioCombobox({
  value,
  onChange,
  placeholder = "Seleccionar convenio…",
  disabled,
}: Props) {
  const { convenios, isLoading } = useConvenios()
  const etiqueta = (item: Convenio) =>
    `${item.accountCode} — ${item.displayName}`

  return (
    <Combobox
      items={convenios}
      value={value}
      onValueChange={onChange}
      disabled={disabled}
      itemToStringLabel={etiqueta}
      isItemEqualToValue={(item, selected) =>
        item.accountCode === selected.accountCode
      }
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
          aria-label="Buscar convenio"
          placeholder="Buscar por nombre o código…"
        />
        <ComboboxEmpty>
          {isLoading ? "Cargando…" : "Sin resultados"}
        </ComboboxEmpty>
        <ComboboxList>
          {(item: Convenio) => (
            <ComboboxItem key={`${item.id}-${item.accountCode}`} value={item}>
              <span className="truncate">{etiqueta(item)}</span>
            </ComboboxItem>
          )}
        </ComboboxList>
      </ComboboxContent>
    </Combobox>
  )
}
