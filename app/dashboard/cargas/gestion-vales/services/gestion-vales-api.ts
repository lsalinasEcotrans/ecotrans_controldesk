import type { DireccionGeorreferenciada } from "@/services/ghost/types"

type ClienteVales = {
  id: number
  convenio_nombre: string
  convenio_account_code: string
  activo: number | boolean
}

export async function consultarClientesVales(): Promise<ClienteVales[]> {
  const respuesta = await fetch("/api/cargas/gestion-vales/clientes", {
    cache: "no-store",
  })
  const datos = await respuesta.json()
  if (!respuesta.ok) {
    throw new Error(
      typeof datos.detail === "string"
        ? datos.detail
        : "No se pudo consultar el catálogo de clientes"
    )
  }
  return datos
}

export type ValePreparado = {
  fila: number
  datos: Record<string, string>
  puntos: { etiqueta: string; texto: string }[]
  errores: Record<string, string>
  tarifa: string | null
  desglose: Record<string, string> | null
  factores?: Record<string, { cantidad: string; unitario: string }> | null
  total: string | null
}

export async function analizarVales(
  clienteId: string,
  archivo: File
): Promise<{
  cliente: string
  filas: ValePreparado[]
}> {
  const body = new FormData()
  body.set("archivo", archivo)
  const respuesta = await fetch(
    `/api/cargas/gestion-vales/${clienteId}/vista-previa`,
    {
      method: "POST",
      body,
    }
  )
  const datos = await respuesta.json()
  if (!respuesta.ok) {
    throw new Error(
      typeof datos.detail === "string"
        ? datos.detail
        : "No se pudo analizar la planilla"
    )
  }
  return datos
}

export async function guardarVales(
  clienteId: string,
  archivo: string,
  solicitud_id: string,
  filas: ValePreparado[],
  direcciones: Record<string, DireccionGeorreferenciada | null>
): Promise<{ id: number }> {
  const respuesta = await fetch(
    `/api/cargas/gestion-vales/${clienteId}/guardar`,
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        archivo,
        solicitud_id,
        filas: filas.map(
          ({ fila, datos, total, puntos, desglose, factores }) => ({
            fila,
            datos,
            total,
            desglose,
            factores,
            direcciones: puntos.map(
              (_, indice) => direcciones[`${fila}-${indice}`]
            ),
          })
        ),
      }),
    }
  )
  const resultado = await respuesta.json()
  if (!respuesta.ok) {
    throw new Error(
      typeof resultado.detail === "string"
        ? resultado.detail
        : "No se pudo guardar la carga"
    )
  }
  return resultado
}

export type ResumenVales = {
  limite_envio: number
  cliente: string
  archivo: string
  total: string
  vales: {
    fila: number
    estado: "PENDIENTE" | "ENVIANDO" | "ENVIADO" | "ERROR" | "REVISION"
    autocab_id: string | null
    error_envio: string | null
    vale: string
    fecha: string
    movil: string
    pasajero: string
    tarifa: string
    total: string
    recorrido: string[]
  }[]
}

export async function consultarCargaVales(url: string) {
  const respuesta = await fetch(url, { cache: "no-store" })
  const datos = await respuesta.json()
  if (!respuesta.ok)
    throw new Error(datos.detail || "No se pudo consultar la carga")
  return datos
}

export async function enviarVales(
  clienteId: string,
  cargaId: string
): Promise<{ enviados: number; error: string | null }> {
  const respuesta = await fetch(
    `/api/cargas/gestion-vales/${clienteId}/cargas/${cargaId}/enviar`,
    { method: "POST" }
  )
  const datos = await respuesta.json()
  if (!respuesta.ok)
    throw new Error(datos.detail || "No se pudo confirmar el envío")
  return datos
}
