"use client"

import useSWR from "swr"

export type Convenio = {
  id: number
  accountCode: string
  displayName: string
}

export type Capability = {
  id: number
  shortCode: string
  name: string
}

async function fetcher(url: string) {
  const res = await fetch(url, { cache: "no-store" })
  if (!res.ok) {
    const err = await res.json().catch(() => ({}))
    throw new Error(err.detail || "Error al cargar catálogo")
  }
  return res.json()
}

export function useConvenios() {
  const { data, error, isLoading } = useSWR<{ convenios: Convenio[] }>(
    "/api/sistema/catalogos/convenios",
    fetcher,
    { revalidateOnFocus: false, dedupingInterval: 60000 }
  )
  return {
    convenios: data?.convenios ?? [],
    isLoading,
    error,
  }
}

export function useCapabilities() {
  const { data, error, isLoading } = useSWR<{ capabilities: Capability[] }>(
    "/api/sistema/catalogos/capabilities",
    fetcher,
    { revalidateOnFocus: false, dedupingInterval: 60000 }
  )
  return {
    capabilities: data?.capabilities ?? [],
    isLoading,
    error,
  }
}
