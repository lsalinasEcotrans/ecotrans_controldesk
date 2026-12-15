"use client"

import * as React from "react"
import { MagnifyingGlass } from "@phosphor-icons/react"

import { Input } from "@/components/ui/input"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"

type Props = {
  q: string
  tipo: string
  activo: string
  onChange: (next: { q?: string; tipo?: string; activo?: string }) => void
}

export default function ModelosCargaFilters({
  q,
  tipo,
  activo,
  onChange,
}: Props) {
  return (
    <div className="flex flex-wrap items-center gap-3">
      <div className="relative">
        <MagnifyingGlass className="pointer-events-none absolute top-1/2 left-2 size-4 -translate-y-1/2 text-muted-foreground" />
        <Input
          value={q}
          onChange={(e) => onChange({ q: e.target.value })}
          placeholder="Buscar por nombre o convenio…"
          className="w-64 pl-8"
        />
      </div>

      <Select
        value={tipo || "all"}
        onValueChange={(v) => onChange({ tipo: v === "all" ? "" : (v ?? "") })}
      >
        <SelectTrigger className="w-40">
          <SelectValue placeholder="Tipo">
            {tipo === "persistente"
              ? "Persistente"
              : tipo === "directo"
                ? "Directo"
                : "Todos los tipos"}
          </SelectValue>
        </SelectTrigger>
        <SelectContent className="w-60">
          <SelectItem value="all">Todos los tipos</SelectItem>
          <SelectItem value="persistente">Persistente</SelectItem>
          <SelectItem value="directo">Directo</SelectItem>
        </SelectContent>
      </Select>

      <Select
        value={activo || "all"}
        onValueChange={(v) =>
          onChange({ activo: v === "all" ? "" : (v ?? "") })
        }
      >
        <SelectTrigger className="w-40">
          <SelectValue placeholder="Estado">
            {activo === "true"
              ? "Activos"
              : activo === "false"
                ? "Inactivos"
                : "Todos"}
          </SelectValue>
        </SelectTrigger>
        <SelectContent>
          <SelectItem value="all">Todos</SelectItem>
          <SelectItem value="true">Activos</SelectItem>
          <SelectItem value="false">Inactivos</SelectItem>
        </SelectContent>
      </Select>
    </div>
  )
}
