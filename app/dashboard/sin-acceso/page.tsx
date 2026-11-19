// app/dashboard/sin-acceso/page.tsx
"use client"

import { Suspense } from "react"
import Link from "next/link"
import { useSearchParams, useRouter } from "next/navigation"
import {
  LockIcon,
  HouseIcon,
  ArrowLeftIcon,
  EnvelopeSimpleIcon,
} from "@phosphor-icons/react"
import { Button, buttonVariants } from "@/components/ui/button"
import { cn } from "@/lib/utils"
import { ChildrenLoader } from "@/components/children-loader"

function SinAccesoContent() {
  const searchParams = useSearchParams()
  const router = useRouter()
  const from = searchParams.get("from")

  return (
    <div className="flex min-h-[60vh] flex-col items-center justify-center gap-6 p-6 text-center">
      <div className="flex size-20 items-center justify-center rounded-full bg-destructive/10">
        <LockIcon className="size-10 text-destructive" weight="duotone" />
      </div>

      <div className="space-y-2">
        <h1 className="text-2xl font-semibold">No tienes acceso</h1>
        <p className="max-w-md text-sm text-muted-foreground">
          No cuentas con los permisos necesarios para acceder a esta sección. Si
          crees que es un error, contacta a tu administrador.
        </p>
        {from && (
          <p className="text-xs text-muted-foreground">
            Ruta intentada:{" "}
            <code className="rounded bg-muted px-1.5 py-0.5">{from}</code>
          </p>
        )}
      </div>

      <div className="flex flex-col gap-2 sm:flex-row">
        <Button variant="outline" onClick={() => router.back()}>
          <ArrowLeftIcon className="mr-2 size-4" />
          Volver atrás
        </Button>
        <Link href="/dashboard" className={cn(buttonVariants())}>
          <HouseIcon className="mr-2 size-4" />
          Ir al inicio
        </Link>
      </div>

      <div className="mt-4 max-w-md rounded-lg border p-4 text-sm">
        <p className="font-medium">¿Necesitas acceso?</p>
        <p className="mt-1 text-muted-foreground">
          Solicita permisos a tu supervisor o al equipo de TI.
        </p>
        <a
          href="mailto:informatica@ecotranschile.cl?subject=Solicitud de acceso a la intranet"
          className="mt-2 inline-flex items-center gap-1 text-primary hover:underline"
        >
          <EnvelopeSimpleIcon className="size-4" />
          informatica@ecotranschile.cl
        </a>
      </div>
    </div>
  )
}

export default function SinAccesoPage() {
  return (
    <Suspense fallback={<ChildrenLoader />}>
      <SinAccesoContent />
    </Suspense>
  )
}
