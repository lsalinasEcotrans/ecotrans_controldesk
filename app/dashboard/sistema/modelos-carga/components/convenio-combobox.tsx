"use client"

import * as React from "react"
import { CaretUpDown, Check, MagnifyingGlass } from "@phosphor-icons/react"

import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover"
import { cn } from "@/lib/utils"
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
  const [open, setOpen] = React.useState(false)
  const [q, setQ] = React.useState("")
  const { convenios, isLoading } = useConvenios()

  const filtrados = React.useMemo(() => {
    const query = q.toLowerCase().trim()
    if (!query) return convenios
    return convenios.filter(
      (c) =>
        c.displayName.toLowerCase().includes(query) ||
        c.accountCode.toLowerCase().includes(query)
    )
  }, [convenios, q])

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger
        render={
          <Button
            variant="outline"
            className="w-full justify-between font-normal"
            disabled={disabled}
          />
        }
      >
        {value ? (
          <span className="truncate">
            {value.accountCode} — {value.displayName}
          </span>
        ) : (
          <span className="text-muted-foreground">{placeholder}</span>
        )}
        <CaretUpDown className="ml-2 size-4 shrink-0 opacity-50" />
      </PopoverTrigger>
      <PopoverContent
        className="w-[--radix-popover-trigger-width] p-0"
        align="start"
      >
        <div className="flex items-center gap-2 border-b px-3 py-2">
          <MagnifyingGlass className="size-4 text-muted-foreground" />
          <Input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Buscar por nombre o código…"
            className="h-7 border-0 bg-transparent p-0 focus-visible:ring-0"
          />
        </div>
        <div className="max-h-64 overflow-auto p-1">
          {isLoading ? (
            <div className="p-3 text-sm text-muted-foreground">Cargando…</div>
          ) : filtrados.length === 0 ? (
            <div className="p-3 text-sm text-muted-foreground">
              Sin resultados
            </div>
          ) : (
            filtrados.map((c) => {
              const selected = value?.accountCode === c.accountCode
              return (
                <button
                  key={`${c.id}-${c.accountCode}`}
                  type="button"
                  onClick={() => {
                    onChange(c)
                    setOpen(false)
                  }}
                  className={cn(
                    "flex w-full items-center gap-2 rounded-sm px-2 py-1.5 text-left text-sm hover:bg-accent",
                    selected && "bg-accent"
                  )}
                >
                  <Check
                    className={cn(
                      "size-4 shrink-0",
                      selected ? "opacity-100" : "opacity-0"
                    )}
                  />
                  <span className="truncate">
                    {c.accountCode} — {c.displayName}
                  </span>
                </button>
              )
            })
          )}
        </div>
      </PopoverContent>
    </Popover>
  )
}
