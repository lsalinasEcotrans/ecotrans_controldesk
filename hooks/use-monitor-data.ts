// hooks/use-monitor-data.ts
"use client"

import useSWR from "swr"

async function fetchMonitorData(
  endpoint: "bookings" | "atrasos",
  apiKey?: string,
  permiso?: string | null
) {
  const url = `/api/monitor/${endpoint}${permiso ? `?permiso=${encodeURIComponent(permiso)}` : ""}`
  const headers: Record<string, string> = {
    "Content-Type": "application/json",
  }
  if (apiKey) headers["x-api-key"] = apiKey

  const res = await fetch(url, {
    method: "POST",
    headers,
    body: JSON.stringify({}),
    cache: "no-store",
  })

  if (!res.ok) {
    const data = await res.json().catch(() => ({}))
    throw new Error(data.detail || "Error al conectar con Autocab")
  }

  return res.json()
}

export function useMonitorBookings(apiKey?: string, permiso?: string | null) {
  const { data, error, isLoading } = useSWR(
    ["monitor-bookings", apiKey, permiso],
    () => fetchMonitorData("bookings", apiKey, permiso),
    {
      refreshInterval: 30000, // ← polling automático cada 30s
      revalidateOnFocus: false,
      keepPreviousData: true,
    }
  )

  return {
    bookings: data?.bookings ?? [],
    loading: isLoading,
    error: error?.message ?? null,
    lastUpdated: data?.updatedAt,
  }
}

export function useMonitorAtrasos(apiKey?: string, permiso?: string | null) {
  const { data, error, isLoading } = useSWR(
    ["monitor-atrasos", apiKey, permiso],
    () => fetchMonitorData("atrasos", apiKey, permiso),
    {
      refreshInterval: 30000,
      revalidateOnFocus: false,
      keepPreviousData: true,
    }
  )

  return {
    bookings: data?.bookings ?? [],
    loading: isLoading,
    error: error?.message ?? null,
    lastUpdated: data?.updatedAt,
  }
}
