// app/login/LoginForm.tsx
"use client"

import { useState } from "react"
import { useRouter } from "next/navigation"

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

      // El JWT quedó en cookie httpOnly. Redirigir.
      router.push("/dashboard")
      router.refresh() // fuerza re-evaluar Server Components con la nueva cookie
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
        <div className="flex flex-col items-center gap-1 text-center">
          <h1 className="text-2xl font-semibold tracking-tight">
            Inicia sesión
          </h1>
          <p className="max-w-sm text-sm text-balance text-muted-foreground">
            Ingresa tu usuario para acceder a tu cuenta
          </p>
        </div>

        <Field>
          <FieldLabel htmlFor="username">Usuario</FieldLabel>
          <Input
            id="username"
            type="text"
            autoComplete="username"
            placeholder="Ingresa usuario"
            value={username}
            onChange={(e) => setUsername(e.target.value)}
            required
            disabled={loading}
          />
        </Field>

        <Field>
          <FieldLabel htmlFor="password">Contraseña</FieldLabel>
          <Input
            id="password"
            type="password"
            autoComplete="current-password"
            placeholder="Ingresa contraseña"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
            disabled={loading}
          />
        </Field>

        {error && (
          <p className="text-center text-sm text-destructive">{error}</p>
        )}

        <Field>
          <Button type="submit" size="lg" className="w-full" disabled={loading}>
            {loading ? "Ingresando..." : "Acceso"}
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
