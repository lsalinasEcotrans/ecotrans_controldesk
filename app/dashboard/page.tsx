"use client"
import { useUser } from "@/components/user-provider"

export default function Page() {
  const { user, loading, hasPermiso } = useUser()

  if (loading) return <div>Cargando...</div>
  if (!user) return null

  return (
    <div>
      <p>Hola, {user.full_name}</p>
    </div>
  )
}
