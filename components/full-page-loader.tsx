"use client"

import Image from "next/image"
import "./full-page-loader.css"

type Props = {
  show: boolean
}

const words = [
  "Seguridad",
  "Puntualidad",
  "Confiabilidad",
  "Comodidad",
  "Flexibilidad",
]

export function FullPageLoader({ show }: Props) {
  return (
    <div
      aria-hidden={!show}
      role="status"
      className={`fixed inset-0 z-50 flex flex-col items-center justify-center gap-8 bg-background/80 backdrop-blur-md transition-all duration-500 ${
        show
          ? "pointer-events-auto scale-100 opacity-100"
          : "pointer-events-none scale-95 opacity-0"
      }`}
    >
      {/* Contenedor central con tarjeta flotante (Glass Card) */}
      <div className="flex flex-col items-center justify-center rounded-3xl p-8 sm:p-12">
        <div className="relative mb-20 flex items-center justify-center">
          <div className="loader"></div>
        </div>

        {/* Logo y palabras animadas */}
        <div className="flex items-center justify-center gap-4 sm:gap-6">
          <div className="flex shrink-0 items-center gap-2.5">
            <div className="relative size-10 sm:size-14">
              <Image
                src="/icon.png"
                alt="Ecotrans"
                fill
                priority
                className="object-contain"
                sizes="(max-width: 768px) 100vw, (max-width: 1200px) 50vw, 33vw"
              />
            </div>

            <div className="font-ecotrans text-2xl font-bold tracking-tight sm:text-3xl">
              <span className="text-verde">Eco</span>
              <span className="text-foreground">trans</span>
            </div>
          </div>

          <div className="h-8 w-px shrink-0 bg-border/60 sm:h-10" />

          <div className="word-window">
            <div className="word-list">
              {words.map((word) => (
                <span key={word} className="word-item text-verde font-semibold">
                  {word}
                </span>
              ))}

              <span className="word-item text-verde font-semibold">
                {words[0]}
              </span>
            </div>
          </div>
        </div>

        {/* Estado de carga decorativo */}
        <div className="mt-8 flex items-center gap-2">
          <span className="relative flex size-2">
            <span className="bg-verde absolute inline-flex size-full animate-ping rounded-full opacity-75" />
            <span className="bg-verde relative inline-flex size-2 rounded-full" />
          </span>

          <p className="shimmer text-xs font-medium tracking-wide text-muted-foreground sm:text-sm">
            Cargando sistema...
          </p>
        </div>
      </div>
    </div>
  )
}
