"use client"

import { useEffect, useId, useRef, useState, type CSSProperties } from "react"
import { createPortal } from "react-dom"

import {
  MapPin,
  MagnifyingGlass,
  SpinnerGap,
  CheckCircle,
  WarningCircle,
  X,
} from "@phosphor-icons/react"

import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Button } from "@/components/ui/button"

import { notify } from "@/lib/toast"

import { useAddressAutocomplete } from "@/hooks/ghost/use-address-autocomplete"

import { resolverDireccion } from "@/services/ghost/ghost-api"

import type {
  DireccionGeorreferenciada,
  GhostSearchResult,
} from "@/services/ghost/types"

type Props = {
  label?: string
  initialText?: string
  placeholder?: string
  value: DireccionGeorreferenciada | null
  onChange: (value: DireccionGeorreferenciada | null) => void
  incluirZona?: boolean
  required?: boolean
  disabled?: boolean
}

export function AddressAutocomplete({
  label = "Dirección",
  initialText = "",
  placeholder = "Buscar dirección...",
  value,
  onChange,
  incluirZona = false,
  required = false,
  disabled = false,
}: Props) {
  const inputId = useId()
  const containerRef = useRef<HTMLDivElement>(null)
  const requestRef = useRef(0)
  const anclaRef = useRef<HTMLDivElement>(null)
  const listaRef = useRef<HTMLDivElement>(null)
  const [posicionLista, setPosicionLista] = useState<CSSProperties | null>(null)

  const [text, setText] = useState(value?.direccion ?? initialText)

  const [open, setOpen] = useState(false)
  const [resolviendo, setResolviendo] = useState(false)

  const { suggestions, isLoading, error, puedeBuscar } = useAddressAutocomplete(
    text,
    open && !value && !disabled && !resolviendo
  )

  const mostrarLista = open && puedeBuscar && !disabled

  useEffect(() => {
    if (!mostrarLista) return

    function ubicarLista() {
      const rect = anclaRef.current?.getBoundingClientRect()
      if (!rect) return

      const alto = window.innerHeight
      const arriba = Math.max(0, rect.top - 8)
      const abajo = Math.max(0, alto - rect.bottom - 8)
      const abrirArriba = abajo < 256 && arriba > abajo
      setPosicionLista({
        left: rect.left,
        width: rect.width,
        top: abrirArriba ? undefined : rect.bottom + 4,
        bottom: abrirArriba ? alto - rect.top + 4 : undefined,
        maxHeight: Math.min(256, abrirArriba ? arriba : abajo),
        visibility: rect.bottom <= 0 || rect.top >= alto ? "hidden" : "visible",
      })
    }

    ubicarLista()
    window.addEventListener("resize", ubicarLista)
    window.addEventListener("scroll", ubicarLista, true)
    return () => {
      window.removeEventListener("resize", ubicarLista)
      window.removeEventListener("scroll", ubicarLista, true)
    }
  }, [mostrarLista])

  useEffect(() => {
    if (value) {
      setText(value.direccion)
      setOpen(false)
    }
  }, [value])

  useEffect(() => {
    function handleOutside(event: PointerEvent) {
      if (
        event.target instanceof Node &&
        !containerRef.current?.contains(event.target) &&
        !listaRef.current?.contains(event.target)
      ) {
        setOpen(false)
      }
    }

    document.addEventListener("pointerdown", handleOutside)

    return () => {
      document.removeEventListener("pointerdown", handleOutside)

      requestRef.current += 1
    }
  }, [])

  function handleTextChange(newText: string) {
    requestRef.current += 1

    setText(newText)
    setResolviendo(false)
    setOpen(true)

    // Invalidar las coordenadas anteriores.

    if (value) {
      onChange(null)
    }
  }

  function handleClear() {
    requestRef.current += 1

    setText("")
    setOpen(false)
    setResolviendo(false)

    onChange(null)
  }

  async function handleSelect(suggestion: GhostSearchResult) {
    const requestId = ++requestRef.current

    setResolviendo(true)
    setOpen(false)
    setText(suggestion.address)

    try {
      const direccion = await resolverDireccion(suggestion, incluirZona)

      if (requestId !== requestRef.current) {
        return
      }

      setText(direccion.direccion)

      onChange(direccion)
    } catch (error: unknown) {
      if (requestId !== requestRef.current) {
        return
      }

      onChange(null)
      setOpen(true)

      notify.error(
        error instanceof Error ? error.message : "Error obteniendo coordenadas"
      )
    } finally {
      if (requestId === requestRef.current) {
        setResolviendo(false)
      }
    }
  }

  return (
    <div ref={containerRef} className="relative space-y-2">
      <Label htmlFor={inputId}>
        {label}

        {required && <span className="ml-1 text-destructive">*</span>}
      </Label>

      <div ref={anclaRef} className="relative">
        <MapPin
          size={18}
          className="absolute top-1/2 left-3 -translate-y-1/2 text-muted-foreground"
        />

        <Input
          id={inputId}
          value={text}
          placeholder={placeholder}
          disabled={disabled || resolviendo}
          autoComplete="off"
          aria-required={required}
          aria-expanded={open && puedeBuscar}
          onChange={(event) => handleTextChange(event.target.value)}
          onFocus={() => {
            if (!value) setOpen(true)
          }}
          onKeyDown={(event) => {
            if (event.key === "Escape") {
              setOpen(false)
            }
          }}
          className="pr-16 pl-10"
        />

        <div className="absolute top-1/2 right-2 flex -translate-y-1/2 items-center gap-1">
          {isLoading || resolviendo ? (
            <SpinnerGap
              size={18}
              className="animate-spin text-muted-foreground"
            />
          ) : value ? (
            <CheckCircle size={18} weight="fill" className="text-emerald-600" />
          ) : (
            <MagnifyingGlass size={18} className="text-muted-foreground" />
          )}

          {text && !disabled && !resolviendo && (
            <Button
              type="button"
              variant="ghost"
              size="icon"
              className="size-7"
              onClick={handleClear}
              aria-label="Limpiar dirección"
            >
              <X size={14} />
            </Button>
          )}
        </div>
      </div>

      {mostrarLista &&
        posicionLista &&
        createPortal(
          <div
            ref={listaRef}
            style={posicionLista}
            className="fixed z-50 overflow-y-auto overscroll-contain rounded-md border bg-popover text-popover-foreground shadow-md"
          >
            {isLoading ? (
              <div className="flex items-center gap-2 p-3 text-sm text-muted-foreground">
                <SpinnerGap size={16} className="animate-spin" />
                Buscando direcciones...
              </div>
            ) : error ? (
              <div className="flex items-center gap-2 p-3 text-sm text-destructive">
                <WarningCircle size={18} />

                {error instanceof Error
                  ? error.message
                  : "Error consultando direcciones"}
              </div>
            ) : suggestions.length === 0 ? (
              <div className="p-3 text-sm text-muted-foreground">
                No se encontraron direcciones.
              </div>
            ) : (
              <div>
                {suggestions.map((suggestion, index) => (
                  <button
                    key={`${
                      suggestion.placeID ??
                      suggestion.customAddressID ??
                      "address"
                    }-${index}`}
                    type="button"
                    onClick={() => handleSelect(suggestion)}
                    className="flex w-full items-start gap-3 border-b p-3 text-left text-sm transition-colors last:border-b-0 hover:bg-accent focus-visible:bg-accent focus-visible:outline-none"
                  >
                    <MapPin
                      size={18}
                      className="mt-0.5 shrink-0 text-muted-foreground"
                    />

                    <span>{suggestion.address}</span>
                  </button>
                ))}
              </div>
            )}
          </div>,
          document.body
        )}

      {value ? (
        <div className="flex items-center gap-1.5 text-xs text-emerald-600">
          <CheckCircle size={14} weight="fill" />
          Dirección georreferenciada
        </div>
      ) : text && !open && !resolviendo ? (
        <div className="flex items-center gap-1.5 text-xs text-amber-600">
          <WarningCircle size={14} />
          Selecciona una dirección válida.
        </div>
      ) : null}
    </div>
  )
}
