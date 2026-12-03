"use client"

import * as React from "react"
import {
  CaretRight,
  File,
  Folder,
  CheckCircle,
  XCircle,
  MinusCircle,
  ArrowSquareOut,
  Hash,
} from "@phosphor-icons/react"

import { Button } from "@/components/ui/button"
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from "@/components/ui/collapsible"
import { appMenu, type AppMenuItem } from "@/config/app-menu"
import { useUser } from "@/components/user-provider"

type Estado =
  | "visible"
  | "sin-permiso"
  | "deshabilitado"
  | "grupo-vacio"
  | "recurso-inexistente"

function estadoHoja(
  item: AppMenuItem,
  hasPermiso: (r: string, a: string) => boolean,
  recursosBd: Set<string> | null
): Estado {
  if (item.enabled === false) return "deshabilitado"
  if (recursosBd && !recursosBd.has(item.key)) return "recurso-inexistente"
  return hasPermiso(item.key, "VER") ? "visible" : "sin-permiso"
}

function estadoGrupo(item: AppMenuItem, hijos: Estado[]): Estado {
  if (item.enabled === false) return "deshabilitado"
  if (hijos.length === 0) return "grupo-vacio"
  return hijos.some((e) => e === "visible") ? "visible" : "sin-permiso"
}

function EstadoBadge({ estado }: { estado: Estado }) {
  const map = {
    visible: {
      icon: <CheckCircle className="size-3" />,
      text: "visible",
      cls: "text-emerald-600",
    },
    "sin-permiso": {
      icon: <MinusCircle className="size-3" />,
      text: "sin permiso",
      cls: "text-amber-600",
    },
    deshabilitado: {
      icon: <XCircle className="size-3" />,
      text: "enabled:false",
      cls: "text-zinc-500",
    },
    "grupo-vacio": {
      icon: <MinusCircle className="size-3" />,
      text: "grupo vacío",
      cls: "text-amber-600",
    },
    "recurso-inexistente": {
      icon: <XCircle className="size-3" />,
      text: "recurso inexistente",
      cls: "text-red-600",
    },
  } as const
  const b = map[estado]
  return (
    <span className={`inline-flex items-center gap-1 text-xs ${b.cls}`}>
      {b.icon}
      {b.text}
    </span>
  )
}

function UrlBadge({ item }: { item: AppMenuItem }) {
  if (item.external) {
    return (
      <span className="inline-flex items-center gap-1 text-xs text-sky-600">
        <ArrowSquareOut className="size-3" />
        externo
      </span>
    )
  }
  if (item.url === "#") {
    return (
      <span className="inline-flex items-center gap-1 text-xs text-zinc-500">
        <Hash className="size-3" />
        placeholder
      </span>
    )
  }
  return null
}

function AppMenuTreeNode({
  node,
  recursosBd,
}: {
  node: AppMenuItem
  recursosBd: Set<string> | null
}) {
  const { hasPermiso } = useUser()

  // ─── Caso A: grupo ─────────────────
  if (node.items && node.items.length > 0) {
    const hijosEstado = node.items.map((h) =>
      estadoHoja(h, hasPermiso, recursosBd)
    )
    const estado = estadoGrupo(node, hijosEstado)

    return (
      <Collapsible defaultOpen>
        <CollapsibleTrigger
          render={
            <Button
              variant="ghost"
              size="sm"
              className="w-full justify-start font-normal aria-expanded:bg-transparent aria-expanded:hover:bg-muted dark:aria-expanded:hover:bg-muted/50"
            />
          }
        >
          <CaretRight className="transition-transform group-data-panel-open/button:rotate-90" />
          <Folder />
          {node.title}
          <code className="ml-2 text-xs text-muted-foreground">{node.key}</code>
          <EstadoBadge estado={estado} />
        </CollapsibleTrigger>
        <CollapsibleContent>
          <div className="ml-4 flex flex-col">
            {node.items.map((child) => (
              <AppMenuTreeNode
                key={child.key}
                node={child}
                recursosBd={recursosBd}
              />
            ))}
          </div>
        </CollapsibleContent>
      </Collapsible>
    )
  }

  // ─── Caso B: hoja — SOLO texto, sin navegación ───
  const estado = estadoHoja(node, hasPermiso, recursosBd)
  return (
    <div className="flex items-center gap-2 rounded-md px-2 py-1.5 text-sm">
      <File className="size-3 text-muted-foreground" />
      <span className="font-normal">{node.title}</span>
      <code className="text-xs text-muted-foreground">{node.key}</code>
      <span className="font-mono text-xs text-muted-foreground">
        {node.url}
      </span>
      <UrlBadge item={node} />
      <EstadoBadge estado={estado} />
    </div>
  )
}

export default function MenuTreeDiagnostico({
  recursosBd = null,
}: {
  recursosBd?: Set<string> | null
}) {
  return (
    <div className="flex w-full flex-col space-y-6 p-6 py-6 text-sm">
      {appMenu.map((node) => (
        <AppMenuTreeNode key={node.key} node={node} recursosBd={recursosBd} />
      ))}
    </div>
  )
}
