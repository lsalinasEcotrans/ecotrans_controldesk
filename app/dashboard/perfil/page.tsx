// app/dashboard/perfil/page.tsx
"use client"

import { useUser } from "@/components/user-provider"

export default function PerfilPage() {
  const { user } = useUser()

  if (!user) return null

  return (
    <div className="p-6">
      <h1 className="text-2xl font-semibold">Mi perfil</h1>
      <p className="text-sm text-muted-foreground">Información de tu cuenta</p>

      <div className="mt-6 space-y-4 rounded border p-6">
        <div>
          <p className="text-sm font-medium text-muted-foreground">Nombre</p>
          <p>{user.full_name}</p>
        </div>
        <div>
          <p className="text-sm font-medium text-muted-foreground">Usuario</p>
          <p className="font-mono text-xs">{user.username}</p>
        </div>
        <div>
          <p className="text-sm font-medium text-muted-foreground">Correo</p>
          <p>{user.correo || "—"}</p>
        </div>
        <div>
          <p className="text-sm font-medium text-muted-foreground">
            Departamento
          </p>
          <p>{user.departamento || "—"}</p>
        </div>
        <div>
          <p className="text-sm font-medium text-muted-foreground">Tipo</p>
          <p>{user.api_externa ? "Autocab" : "Local"}</p>
        </div>
      </div>
    </div>
  )
}
