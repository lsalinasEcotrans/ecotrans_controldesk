// app/dashboard/configuracion/pax-importantes/services/pax-api.ts
import type { PaxFormData, PaxImportante } from "../types"

async function handle<T>(res: Response): Promise<T> {
  const data = await res.json().catch(() => ({}))
  if (!res.ok) {
    throw new Error((data as any).detail || `Error ${res.status}`)
  }
  return data as T
}

export const paxApi = {
  async listar(
    page: number = 1,
    q: string = ""
  ): Promise<{ pax: PaxImportante[]; total: number }> {
    const res = await fetch(
      `/api/configuracion/pax-importantes?page=${page}&q=${encodeURIComponent(q)}`,
      {
        cache: "no-store",
      }
    )
    return handle<{ pax: PaxImportante[]; total: number }>(res)
  },

  async crear(payload: PaxFormData): Promise<{ id: number }> {
    const res = await fetch("/api/configuracion/pax-importantes", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    })
    return handle<{ id: number }>(res)
  },

  async actualizar(id: number, payload: PaxFormData): Promise<void> {
    const res = await fetch(`/api/configuracion/pax-importantes/${id}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    })
    await handle(res)
  },

  async cambiarEstado(
    id: number,
    estado: "ACTIVO" | "INACTIVO"
  ): Promise<void> {
    const res = await fetch(`/api/configuracion/pax-importantes/${id}/estado`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ estado }),
    })
    await handle(res)
  },

  async eliminar(id: number): Promise<void> {
    const res = await fetch(`/api/configuracion/pax-importantes/${id}`, {
      method: "DELETE",
    })
    await handle(res)
  },
}
