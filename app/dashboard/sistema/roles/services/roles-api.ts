// app/dashboard/sistema/roles/services/roles-api.ts
import type { PermisoRol, Rol, RolesListResponse } from "../types"

async function handle<T>(res: Response): Promise<T> {
  const data = await res.json().catch(() => ({}))
  if (!res.ok) {
    throw new Error((data as any).detail || `Error ${res.status}`)
  }
  return data as T
}

export const rolesApi = {
  async listar(): Promise<RolesListResponse> {
    const res = await fetch("/api/sistema/roles", { cache: "no-store" })
    return handle<RolesListResponse>(res)
  },

  async crear(payload: {
    clave: string
    nombre: string
    descripcion: string | null
  }): Promise<{ id: number; ok: boolean }> {
    const res = await fetch("/api/sistema/roles", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    })
    return handle<{ id: number; ok: boolean }>(res)
  },

  async actualizar(
    id: number,
    payload: { nombre: string; descripcion: string | null }
  ): Promise<void> {
    const res = await fetch(`/api/sistema/roles/${id}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    })
    await handle(res)
  },

  async eliminar(id: number): Promise<void> {
    const res = await fetch(`/api/sistema/roles/${id}`, { method: "DELETE" })
    await handle(res)
  },

  async cambiarEstado(id: number, activo: boolean): Promise<void> {
    const res = await fetch(`/api/sistema/roles/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ activo }),
    })
    await handle(res)
  },

  async obtenerPermisos(id: number): Promise<PermisoRol> {
    const res = await fetch(`/api/sistema/roles/${id}/permisos`, {
      cache: "no-store",
    })
    return handle<PermisoRol>(res)
  },

  async guardarPermisos(
    id: number,
    permisos: Record<string, string[]>
  ): Promise<{ ok: boolean; total: number; afecta_usuario_actual: boolean }> {
    const res = await fetch(`/api/sistema/roles/${id}/permisos`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ permisos }),
    })
    return handle<{
      ok: boolean
      total: number
      afecta_usuario_actual: boolean
    }>(res)
  },
}
