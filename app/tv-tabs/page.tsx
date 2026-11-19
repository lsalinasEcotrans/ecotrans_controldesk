// app/tv-tabs/page.tsx
"use client"

import { TvTabs } from "@/components/tv-tabs"

export default function TVTabsPage() {
  return <TvTabs apiKey={process.env.NEXT_PUBLIC_MONITOR_API_KEY || ""} />
}
