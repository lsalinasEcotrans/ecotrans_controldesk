"use client"

import { useEffect, useState } from "react"
import useSWR from "swr"

import { fetchGhostAutocomplete } from "@/services/ghost/ghost-api"

export function useAddressAutocomplete(text: string, enabled = true) {
  const [debouncedText, setDebouncedText] = useState("")

  const normalizedText = text.trim()

  useEffect(() => {
    const timeout = setTimeout(() => {
      setDebouncedText(normalizedText)
    }, 400)

    return () => clearTimeout(timeout)
  }, [normalizedText])

  const puedeBuscar = enabled && normalizedText.length >= 3

  const esperandoDebounce = puedeBuscar && normalizedText !== debouncedText

  const key =
    puedeBuscar && !esperandoDebounce
      ? ["ghost-autocomplete", debouncedText]
      : null

  const { data, error, isLoading, isValidating } = useSWR(
    key,
    () => fetchGhostAutocomplete(debouncedText),
    {
      revalidateOnFocus: false,
      revalidateOnReconnect: false,
      shouldRetryOnError: false,
      dedupingInterval: 2000,
      keepPreviousData: false,
    }
  )

  return {
    suggestions: key ? (data?.searchResults ?? []) : [],
    isLoading:
      esperandoDebounce || (puedeBuscar && (isLoading || isValidating)),
    error: key ? error : undefined,
    puedeBuscar,
  }
}
