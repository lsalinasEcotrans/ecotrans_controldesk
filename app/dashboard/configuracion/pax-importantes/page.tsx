"use client"

import { useState, useEffect } from "react"
import { useUser } from "@/components/user-provider"
import { Button } from "@/components/ui/button"
import { buttonVariants } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import {
  PlusIcon,
  MagnifyingGlassIcon,
  DownloadSimpleIcon,
} from "@phosphor-icons/react"
import { ChildrenLoader } from "@/components/children-loader"
import { usePax } from "./hooks/use-pax"
import { PaxTable } from "./components/pax-table"
import { PaxFormDialog } from "./components/pax-form-dialog"
import { PaxToggleDialog } from "./components/pax-toggle-dialog"
import { PaxDeleteDialog } from "./components/pax-delete-dialog"
import type { PaxImportante } from "./types"
import { cn } from "@/lib/utils"

export default function PaxImportantesPage() {
  const { hasPermiso } = useUser()
  const puedeVer = hasPermiso("configuracion.pax-importantes", "VER")
  const puedeEjecutar = hasPermiso("configuracion.pax-importantes", "EJECUTAR")
  const puedeExportar = puedeEjecutar // O un permiso específico si lo creas

  // Estados de paginación y búsqueda
  const [page, setPage] = useState(1)
  const [busqueda, setBusqueda] = useState("")
  const [busquedaDebounced, setBusquedaDebounced] = useState("")

  // Debounce para la búsqueda (evita llamar a la API en cada tecla)
  useEffect(() => {
    const timer = setTimeout(() => {
      setBusquedaDebounced(busqueda)
      setPage(1) // Volver a la página 1 al buscar
    }, 500)
    return () => clearTimeout(timer)
  }, [busqueda])

  const { pax, total, loading, error, setError, recargar } = usePax(
    puedeVer,
    page,
    busquedaDebounced
  )

  // Estados para modales
  const [formOpen, setFormOpen] = useState(false)
  const [editingPax, setEditingPax] = useState<PaxImportante | null>(null)

  const [toggleTarget, setToggleTarget] = useState<PaxImportante | null>(null)
  const [deleteTarget, setDeleteTarget] = useState<PaxImportante | null>(null)

  if (!puedeVer) {
    return (
      <div className="p-6">
        <p className="text-destructive">
          No tienes permiso para ver esta sección.
        </p>
      </div>
    )
  }

  const abrirCrear = () => {
    setEditingPax(null)
    setFormOpen(true)
  }

  const abrirEditar = (pax: PaxImportante) => {
    setEditingPax(pax)
    setFormOpen(true)
  }

  // Lógica de paginación
  const totalPages = Math.ceil(total / 20)
  const puedeAnterior = page > 1
  const puedeSiguiente = page < totalPages

  return (
    <div className="space-y-6 p-6">
      {/* Header: Título + Botones */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-semibold">Pasajeros Importantes</h1>
          <p className="text-sm text-muted-foreground">
            Mantenedor de pasajeros con trato preferencial
          </p>
        </div>
        <div className="flex gap-2">
          {puedeExportar && (
            <a
              href="/api/configuracion/pax-importantes/exportar"
              download
              className={cn(buttonVariants({ variant: "outline" }))}
            >
              <DownloadSimpleIcon className="mr-2 size-4" /> Exportar
            </a>
          )}
          {puedeEjecutar && (
            <Button onClick={abrirCrear}>
              <PlusIcon className="mr-2 size-4" /> Nuevo pasajero
            </Button>
          )}
        </div>
      </div>

      {/* Barra de Búsqueda */}
      <div className="relative max-w-md">
        <MagnifyingGlassIcon className="absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
        <Input
          placeholder="Buscar por nombre, empresa o teléfono..."
          value={busqueda}
          onChange={(e) => setBusqueda(e.target.value)}
          className="pl-9"
        />
      </div>

      {error && (
        <div className="rounded border border-destructive/50 bg-destructive/10 p-3 text-sm text-destructive">
          {error}
          <button
            className="ml-3 text-xs underline"
            onClick={() => setError(null)}
          >
            cerrar
          </button>
        </div>
      )}

      {loading ? (
        <ChildrenLoader />
      ) : pax.length === 0 ? (
        <div className="py-12 text-center text-muted-foreground">
          No hay pasajeros importantes registrados
        </div>
      ) : (
        <>
          <PaxTable
            pax={pax}
            puedeEjecutar={puedeEjecutar}
            onEditar={abrirEditar}
            onToggle={(p) => setToggleTarget(p)}
            onEliminar={(p) => setDeleteTarget(p)}
          />

          {/* Paginación */}
          {totalPages > 1 && (
            <div className="flex items-center justify-between text-sm text-muted-foreground">
              <p>
                Mostrando {pax.length} de {total} registros
              </p>
              <div className="flex items-center gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  disabled={!puedeAnterior}
                  onClick={() => setPage((p) => p - 1)}
                >
                  Anterior
                </Button>
                <span className="px-4 font-medium">
                  Página {page} de {totalPages}
                </span>
                <Button
                  variant="outline"
                  size="sm"
                  disabled={!puedeSiguiente}
                  onClick={() => setPage((p) => p + 1)}
                >
                  Siguiente
                </Button>
              </div>
            </div>
          )}
        </>
      )}

      {/* Modales */}
      <PaxFormDialog
        open={formOpen}
        editing={editingPax}
        onOpenChange={setFormOpen}
        onSaved={recargar}
      />

      <PaxToggleDialog
        target={toggleTarget}
        onClose={() => setToggleTarget(null)}
        onDone={recargar}
        onError={setError}
      />

      <PaxDeleteDialog
        target={deleteTarget}
        onClose={() => setDeleteTarget(null)}
        onDone={recargar}
        onError={setError}
      />
    </div>
  )
}
