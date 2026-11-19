"use client"

import { useState } from "react"
import Link from "next/link"
import Image from "next/image"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { EnvelopeSimpleIcon, CheckCircleIcon } from "@phosphor-icons/react"
import { notify } from "@/lib/toast"

function BrandLogo({
  className,
  textClassName,
}: {
  className?: string
  textClassName?: string
}) {
  return (
    <div className={className}>
      <div className="relative flex size-14 items-center justify-center">
        <Image
          src="/icon.png"
          alt=""
          width={512}
          height={512}
          priority
          className="size-full object-contain"
        />
      </div>
      <span
        className={`font-ecotrans text-3xl font-semibold ${textClassName ?? ""}`}
      >
        <span className="text-verde">Eco</span>
        <span className="text-negro">trans</span>
      </span>
    </div>
  )
}

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState("")
  const [loading, setLoading] = useState(false)
  const [sent, setSent] = useState(false)

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    setLoading(true)
    try {
      const res = await fetch("/api/auth/forgot-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email }),
      })
      const data = await res.json().catch(() => ({}))
      if (!res.ok) {
        throw new Error(data.detail || "Error al enviar la solicitud")
      }
      setSent(true)
      notify.success("Solicitud enviada", data.message || "Revisa tu correo")
    } catch (err: any) {
      notify.error("No se pudo enviar", err.message || "Intenta nuevamente")
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="relative flex min-h-screen flex-col overflow-hidden bg-background">
      <header className="absolute top-0 z-20 flex w-full items-center justify-between p-6">
        <BrandLogo
          className="relative z-10 flex items-center"
          textClassName="text-sidebar-foreground"
        />
      </header>

      <div className="absolute top-1/2 left-0 -ml-12 hidden h-[80vh] w-[25vw] -translate-y-1/2 overflow-hidden rounded-r-3xl lg:block xl:w-[30vw]">
        <Image
          src="/images/left.jpg"
          alt=""
          fill
          sizes="(max-width: 768px) 100vw, 50vw"
          className="object-cover"
          priority
        />
        <div className="absolute inset-0 bg-[#3C4442]/60 mix-blend-multiply" />
      </div>

      <div className="absolute top-1/2 right-0 -mr-12 hidden h-[80vh] w-[25vw] -translate-y-1/2 overflow-hidden rounded-l-3xl lg:block xl:w-[30vw]">
        <Image
          src="/images/right.jpg"
          alt=""
          fill
          sizes="(max-width: 768px) 100vw, 50vw"
          className="object-cover"
          priority
        />
        <div className="absolute inset-0 bg-[#3C4442]/60 mix-blend-multiply" />
      </div>

      <main className="relative z-10 flex flex-1 items-center justify-center p-6">
        <div className="w-full max-w-sm space-y-8">
          <div className="space-y-2 text-center lg:text-left">
            <div className="mb-4 flex justify-center lg:justify-start">
              <div className="flex size-10 items-center justify-center rounded-lg border bg-muted/50">
                {sent ? (
                  <CheckCircleIcon className="size-5 text-green-600" />
                ) : (
                  <EnvelopeSimpleIcon className="size-5 text-muted-foreground" />
                )}
              </div>
            </div>

            {sent ? (
              <>
                <h1 className="text-2xl font-semibold tracking-tight">
                  Revisa tu correo
                </h1>
                <p className="text-sm text-muted-foreground">
                  Si <strong>{email}</strong> está registrado, recibirás un
                  enlace para restablecer tu contraseña. El enlace expira en 30
                  minutos.
                </p>
              </>
            ) : (
              <>
                <h1 className="text-2xl font-semibold tracking-tight">
                  Recuperar contraseña
                </h1>
                <p className="text-sm text-muted-foreground">
                  Ingresa tu correo y te enviaremos un enlace para restablecer
                  tu contraseña.
                </p>
              </>
            )}
          </div>

          {!sent && (
            <form className="space-y-4" onSubmit={handleSubmit}>
              <div className="space-y-2">
                <Label htmlFor="email">Correo electrónico</Label>
                <Input
                  id="email"
                  type="email"
                  placeholder="ejemplo@ecotranschile.cl"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  required
                  disabled={loading}
                />
              </div>

              <Button type="submit" className="w-full" disabled={loading}>
                {loading ? "Enviando..." : "Enviar enlace de recuperación"}
              </Button>
            </form>
          )}

          <div className="text-center text-sm text-muted-foreground lg:text-left">
            ¿Recordaste tu contraseña?{" "}
            <Link
              href="/login"
              className="font-medium text-primary hover:underline"
            >
              Volver al inicio de sesión
            </Link>
          </div>
        </div>
      </main>

      <footer className="relative z-20 flex w-full items-center justify-between p-6 text-xs text-muted-foreground">
        <div></div>
        <div>
          © {new Date().getFullYear()} Ecotrans. Todos los derechos reservados.
        </div>
      </footer>
    </div>
  )
}
