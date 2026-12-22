const ruta = "/api/configuracion/gestion-tarifaria"

export type RecursoTarifario = "clientes" | "tarifas" | "asignaciones"

type Base = {
  id: number
  activo: boolean | number
  created_at: string
  created_by: number
  creado_por: string | null
}

type DatosTarifarios = {
  clientes: (Base & {
    convenio_id: number
    convenio_nombre: string
    convenio_account_code: string
  })[]
  tarifas: (Base & {
    movil: string
    capacidad: string
    tag: number
    minuto: number
    kilometro: number
    bandera: number
  })[]
  asignaciones: (Base & { cliente_id: number; tarifa_id: number })[]
}

async function leerRespuesta(respuesta: Response) {
  const datos = await respuesta.json()
  if (!respuesta.ok) {
    throw new Error(
      typeof datos.detail === "string"
        ? datos.detail
        : "No se pudo completar la operación"
    )
  }
  return datos
}

export async function consultarTarifaria(): Promise<DatosTarifarios> {
  return leerRespuesta(await fetch(ruta, { cache: "no-store" }))
}

export async function guardarRegistroTarifario(
  recurso: RecursoTarifario,
  datos: Record<string, string | number | boolean>,
  id?: number
) {
  return leerRespuesta(
    await fetch(`${ruta}?recurso=${recurso}${id == null ? "" : `&id=${id}`}`, {
      method: id == null ? "POST" : "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(datos),
    })
  )
}
