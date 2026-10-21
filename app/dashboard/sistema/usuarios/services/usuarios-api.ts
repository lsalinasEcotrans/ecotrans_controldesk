// app/dashboard/sistema/usuarios/services/usuarios-api.ts
import type {
  AutocabUsuario,
  Usuario,
  UsuarioImportadoForm,
  UsuarioLocalForm,
  UsuarioUpdateForm,
} from "../types"

async function handle<T>(res: Response): Promise<T> {
  const data = await res.json().catch(() => ({}))
  if (!res.ok) {
    throw new Error((data as any).detail || `Error ${res.status}`)
  }
  return data as T
}

export const usuariosApi = {
  async listar(): Promise<Usuario[]> {
    const res = await fetch("/api/sistema/usuarios", { cache: "no-store" })
    const data = await handle<{ usuarios: Usuario[] }>(res)
    return data.usuarios || []
  },

  async obtener(id: number): Promise<Usuario> {
    const res = await fetch(`/api/sistema/usuarios/${id}`, {
      cache: "no-store",
    })
    return handle<Usuario>(res)
  },

  async crearLocal(payload: UsuarioLocalForm): Promise<{ id: number }> {
    const res = await fetch("/api/sistema/usuarios/local", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    })
    return handle<{ id: number }>(res)
  },

  async listarAutocabDisponibles(
    incluirBots = false
  ): Promise<AutocabUsuario[]> {
    const url = `/api/sistema/usuarios/autocab/disponibles?incluir_bots=${incluirBots}`
    const res = await fetch(url, { cache: "no-store" })
    const data = await handle<{ usuarios: AutocabUsuario[] }>(res)
    return data.usuarios || []
  },

  async importar(payload: UsuarioImportadoForm): Promise<{ id: number }> {
    const res = await fetch("/api/sistema/usuarios/importar", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    })
    return handle<{ id: number }>(res)
  },

  async actualizar(id: number, payload: UsuarioUpdateForm): Promise<void> {
    const res = await fetch(`/api/sistema/usuarios/${id}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    })
    await handle(res)
  },

  async asignarRoles(id: number, roles: number[]): Promise<void> {
    const res = await fetch(`/api/sistema/usuarios/${id}/roles`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ roles }),
    })
    await handle(res)
  },

  async cambiarEstado(id: number, estado: string): Promise<void> {
    const res = await fetch(`/api/sistema/usuarios/${id}/estado`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ estado }),
    })
    await handle(res)
  },
}
