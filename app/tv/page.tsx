// app/tv/page.tsx
"use client"

import { MonitorBoard } from "@/components/monitor-board"

export default function TVPage() {
  return (
    <MonitorBoard
      apiKey={process.env.NEXT_PUBLIC_MONITOR_API_KEY || ""}
      variante="tv"
    />
  )
}
