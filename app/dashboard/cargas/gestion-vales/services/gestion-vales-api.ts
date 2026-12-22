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
