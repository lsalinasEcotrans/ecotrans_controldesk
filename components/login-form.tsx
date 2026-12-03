"use client"

import { useState } from "react"
import { useRouter } from "next/navigation"

import {
  User,
  LockKey,
  Eye,
  EyeSlash,
  SignIn,
  SpinnerGap,
} from "@phosphor-icons/react"

import { cn } from "@/lib/utils"
import { Button } from "@/components/ui/button"
import {
  Field,
  FieldDescription,
  FieldGroup,
  FieldLabel,
} from "@/components/ui/field"
import { Input } from "@/components/ui/input"

export function LoginForm({
  className,
  ...props
}: React.ComponentProps<"form">) {
  const router = useRouter()

  const [username, setUsername] = useState("")
  const [password, setPassword] = useState("")
  const [showPassword, setShowPassword] = useState(false)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState("")

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    setLoading(true)
    setError("")

    try {
      const response = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ username, password }),
      })

      const data = await response.json()

      if (!response.ok || !data.authenticated) {
        setError(data.message || "Usuario o contraseña incorrectos")
        return
      }

      router.push("/dashboard")
      router.refresh()
    } catch {
      setError("No se pudo conectar con el servidor")
    } finally {
      setLoading(false)
    }
  }

  return (
    <form
      onSubmit={handleSubmit}
      className={cn("flex flex-col gap-6", className)}
      {...props}
    >
      <FieldGroup>
        {/* ENCABEZADO */}
        <div className="flex flex-col items-center gap-1 text-center">
          <h1 className="text-2xl font-semibold tracking-tight">
            Inicia sesión
          </h1>

          <p className="max-w-sm text-sm text-balance text-muted-foreground">
            Ingresa tu usuario para acceder a tu cuenta
          </p>
        </div>

        {/* USUARIO */}
        <Field>
          <FieldLabel htmlFor="username">Usuario</FieldLabel>

          <div className="relative">
            <User
              aria-hidden="true"
              className="pointer-events-none absolute top-1/2 left-4 z-10 size-5 -translate-y-1/2 text-muted-foreground"
            />

            <Input
              id="username"
              type="text"
              autoComplete="username"
              placeholder="Ingresa usuario"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              className="pl-11!"
              required
              disabled={loading}
            />
          </div>
        </Field>

        {/* CONTRASEÑA */}
        <Field>
          <FieldLabel htmlFor="password">Contraseña</FieldLabel>

          <div className="relative">
            <LockKey
              aria-hidden="true"
              className="pointer-events-none absolute top-1/2 left-4 z-10 size-5 -translate-y-1/2 text-muted-foreground"
            />

            <Input
              id="password"
              type={showPassword ? "text" : "password"}
              autoComplete="current-password"
              placeholder="Ingresa contraseña"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="pr-12! pl-11!"
              required
              disabled={loading}
            />

            <button
              type="button"
              onClick={() => setShowPassword((prev) => !prev)}
              disabled={loading}
              aria-label={
                showPassword ? "Ocultar contraseña" : "Mostrar contraseña"
              }
              className="absolute top-1/2 right-3 z-10 flex size-8 -translate-y-1/2 cursor-pointer items-center justify-center rounded-full text-muted-foreground transition-colors hover:bg-muted hover:text-foreground focus-visible:outline-2 focus-visible:outline-ring disabled:pointer-events-none disabled:opacity-50"
            >
              {showPassword ? (
                <EyeSlash className="size-5" />
              ) : (
                <Eye className="size-5" />
              )}
            </button>
          </div>
        </Field>

        {/* MENSAJE DE ERROR */}
        {error && (
          <p role="alert" className="text-center text-sm text-destructive">
            {error}
          </p>
        )}

        {/* ACCESO */}
        <Field>
          <Button type="submit" size="lg" className="w-full" disabled={loading}>
            {loading ? (
              <>
                <SpinnerGap className="size-5 animate-spin" />
                Ingresando...
              </>
            ) : (
              <>Acceso</>
            )}
          </Button>

          <FieldDescription className="text-center">
            <a
              href="/change"
              className="underline-offset-4 hover:text-foreground hover:underline"
            >
              ¿Olvidaste tu contraseña?
            </a>
          </FieldDescription>
        </Field>
      </FieldGroup>
    </form>
  )
}
