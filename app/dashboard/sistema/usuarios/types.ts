// app/dashboard/sistema/usuarios/types.ts

export type RolResumen = {
  id: number
  clave: string
  nombre: string
}

export type Usuario = {
  id: number
  usuario: string
  full_name: string
  api_externa: boolean
  id_api_externa: string | null
  cargo: string | null
  departamento: string | null
  correo: string | null
  anexo: string | null
  telefono: string | null
  estado: "ACTIVO" | "BLOQUEADO" | "INACTIVO" | "PENDIENTE"
  creado_en: string
  actualizado_en: string
  roles: RolResumen[]
}

export type UsuarioLocalForm = {
  usuario: string
  password: string
  full_name: string
  correo: string
  cargo: string
  departamento: string
  anexo: string
  telefono: string
}

export type UsuarioImportadoForm = {
  id_api_externa: string
  full_name: string
  correo: string
  cargo: string
  departamento: string
  anexo: string
  telefono: string
}

export type UsuarioUpdateForm = {
  full_name: string
  correo: string
  cargo: string
  departamento: string
  anexo: string
  telefono: string
}

export type AutocabUsuario = {
  id_api_externa: string
  username: string
  full_name: string
  email: string | null
  extension: string | null
  mobile: string | null
  user_group_id: number | null
}
