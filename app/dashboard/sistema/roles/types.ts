// app/dashboard/sistema/roles/types.ts

export type Rol = {
  id: number
  clave: string
  nombre: string
  descripcion: string | null
  es_sistema: boolean
  activo: boolean
  usuarios_asignados: number
  creado_en: string
  actualizado_en: string
}

export type PermisoRol = {
  es_sistema: boolean
  recursos_disponibles: string[]
  asignados: Record<string, string[]>
}

export type RolesListResponse = {
  roles: Rol[]
  recursos_disponibles: string[]
}

export type RolFormData = {
  clave: string
  nombre: string
  descripcion: string
}
