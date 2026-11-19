"use client"

import * as React from "react"
import { useParams, useRouter } from "next/navigation"
import {
  PencilSimple,
  ArrowLeft,
  Clock,
  User,
  Buildings,
} from "@phosphor-icons/react"
import useSWR from "swr"

import { Button } from "@/components/ui/button"
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"

async function fetcher(url: string) {
  const res = await fetch(url, { cache: "no-store" })
  if (!res.ok) {
    const err = await res.json().catch(() => ({}))
    throw new Error(err.detail || "Error al cargar")
  }
  return res.json()
}

export default function VerModeloPage() {
  const params = useParams()
  const router = useRouter()
  const id = Number(params.id)

  const {
    data: modelo,
    error,
    isLoading,
  } = useSWR(id ? `/api/sistema/modelos-carga/${id}` : null, fetcher)

  if (isLoading) {
    return <div className="p-8 text-sm text-muted-foreground">Cargando…</div>
  }

  if (error || !modelo) {
    return (
      <div className="p-8 text-sm text-destructive">
        {error?.message || "Modelo no encontrado"}
      </div>
    )
  }

  const campos = modelo.campos ?? {}
  const entradas = Object.entries(campos) as [string, any][]

  return (
    <div className="mx-auto flex w-full max-w-5xl flex-col gap-6 py-8">
      {/* Encabezado */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <Button
            variant="ghost"
            size="icon"
            onClick={() => router.push("/dashboard/sistema/modelos-carga")}
          >
            <ArrowLeft />
          </Button>
          <div>
            <h1 className="text-2xl font-semibold">{modelo.nombre}</h1>
            <p className="text-sm text-muted-foreground">
              {modelo.descripcion || "Sin descripción"}
            </p>
          </div>
        </div>
        <Button
          onClick={() =>
            router.push(`/dashboard/sistema/modelos-carga/${id}/editar`)
          }
        >
          <PencilSimple /> Editar
        </Button>
      </div>

      {/* Datos generales */}
      <Card>
        <CardHeader>
          <CardTitle>Datos generales</CardTitle>
        </CardHeader>
        <CardContent className="grid grid-cols-2 gap-4 text-sm">
          <div className="flex flex-col gap-1">
            <span className="text-muted-foreground">Tipo</span>
            <Badge variant="outline">{modelo.tipo}</Badge>
          </div>
          <div className="flex flex-col gap-1">
            <span className="text-muted-foreground">Estado</span>
            <Badge variant={modelo.activo ? "default" : "secondary"}>
              {modelo.activo ? "Activo" : "Inactivo"}
            </Badge>
          </div>
          <div className="flex flex-col gap-1">
            <span className="text-muted-foreground">Convenio</span>
            <span>
              {modelo.convenio_account_code
                ? `${modelo.convenio_account_code} — ${modelo.convenio_nombre ?? ""}`
                : "—"}
            </span>
          </div>
          <div className="flex flex-col gap-1">
            <span className="text-muted-foreground">Versión</span>
            <span>{modelo.version}</span>
          </div>
          <div className="flex flex-col gap-1">
            <span className="text-muted-foreground">Creado</span>
            <span className="text-xs">
              {new Date(modelo.created_at).toLocaleString("es-CL")}
            </span>
          </div>
          <div className="flex flex-col gap-1">
            <span className="text-muted-foreground">Actualizado</span>
            <span className="text-xs">
              {new Date(modelo.updated_at).toLocaleString("es-CL")}
            </span>
          </div>
        </CardContent>
      </Card>

      {/* Campos */}
      <Card>
        <CardHeader>
          <CardTitle>Campos del modelo</CardTitle>
          <CardDescription>
            Configuración de cada campo (visible, requerido, origen)
          </CardDescription>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Campo</TableHead>
                <TableHead>Visible</TableHead>
                <TableHead>Requerido</TableHead>
                <TableHead>Origen</TableHead>
                <TableHead>Configuración</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {entradas.map(([key, cfg]) => (
                <TableRow key={key}>
                  <TableCell className="font-medium capitalize">
                    {key}
                  </TableCell>
                  <TableCell>{cfg.visible ? "Sí" : "No"}</TableCell>
                  <TableCell>{cfg.requerido ? "Sí" : "No"}</TableCell>
                  <TableCell>
                    <Badge variant="outline">{cfg.origen}</Badge>
                  </TableCell>
                  <TableCell className="text-xs text-muted-foreground">
                    {cfg.origen === "fijo" && cfg.valor && (
                      <span>Valor: {cfg.valor}</span>
                    )}
                    {cfg.origen === "plantilla" && cfg.plantilla && (
                      <span>{cfg.plantilla}</span>
                    )}
                    {cfg.origen === "excel" && "—"}
                    {cfg.capability_id && (
                      <span>
                        {" "}
                        · {cfg.name} ({cfg.short_code})
                      </span>
                    )}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  )
}
