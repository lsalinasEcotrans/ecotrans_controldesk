"use client"

import { useEffect, Suspense } from "react"
import { usePathname, useSearchParams } from "next/navigation"
import NProgress from "nprogress"

NProgress.configure({
  showSpinner: false,
  trickleSpeed: 100,
  minimum: 0.1,
})

function TopLoaderContent() {
  const pathname = usePathname()
  const searchParams = useSearchParams()

  // Cuando la ruta cambia → termina la barra
  useEffect(() => {
    NProgress.done()
  }, [pathname, searchParams])

  // Interceptar clicks en links internos → inicia la barra
  useEffect(() => {
    const handleClick = (e: MouseEvent) => {
      // Ignorar si tiene modificadores
      if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return
      if (e.button !== 0) return

      const target = (e.target as HTMLElement)?.closest("a")
      if (!target) return

      const href = target.getAttribute("href")
      if (!href) return

      // Ignorar externos, anclas y links con target="_blank"
      if (target.target === "_blank") return
      if (href.startsWith("#")) return
      if (href.startsWith("http") && !href.startsWith(window.location.origin))
        return

      // Ignorar si es la misma ruta
      const currentPath = window.location.pathname + window.location.search

      if (href === currentPath) return

      NProgress.start()
    }

    document.addEventListener("click", handleClick)
    return () => document.removeEventListener("click", handleClick)
  }, [])

  return null
}

// Suspense para compatibilidad con el prerenderizado de Next.js
export function TopLoader() {
  return (
    <Suspense fallback={null}>
      <TopLoaderContent />
    </Suspense>
  )
}
