// components/swr-provider.tsx
"use client"

import { SWRConfig } from "swr"

export function SWRProvider({ children }: { children: React.ReactNode }) {
  return (
    <SWRConfig
      value={{
        revalidateOnFocus: false, // no refetch al volver a la pestaña
        revalidateOnReconnect: true, // sí refetch si se recupera la red
        dedupingInterval: 5000, // 5s: si navegas rápido, no refetch
        errorRetryCount: 2,
      }}
    >
      {children}
    </SWRConfig>
  )
}
