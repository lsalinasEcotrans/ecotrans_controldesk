export type FilaServicio = {
  numero: number
  datos: Record<string, string>
  errores: Record<string, string>
  errores_nomina?: Record<string, string>
  estado_pasajero?: "nuevo" | "inactivo"
  pasajero_id?: number
  pasajero?: Record<string, unknown>
}

export type VistaServicios = {
  modelo: string
  version: number
  clave: string | null
  grupo: boolean
  sentido: "directo" | "invertido"
  direcciones_fijas?: Partial<Record<"origen" | "destino", unknown>>
  fuentes_direccion: Record<"origen" | "destino", string | null>
  columnas: {
    campo: string
    titulo: string
    requerido: boolean
    tipo_libre?: string
    validacion?: string
  }[]
  filas: FilaServicio[]
}

export async function validarExcelServicios(
  modeloId: number,
  accion: "vista-previa" | "revalidar",
  datos: FormData | { version: number; filas: FilaServicio[] }
): Promise<VistaServicios> {
  const response = await fetch(
    `/api/cargas/modelos/${modeloId}/servicios/${accion}`,
    {
      method: "POST",
      ...(datos instanceof FormData
        ? { body: datos }
        : {
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              version: datos.version,
              filas: datos.filas.map(({ numero, datos }) => ({
                numero,
                datos,
              })),
            }),
          }),
    }
  )
  const resultado = await response.json()
  if (!response.ok)
    throw new Error(
      typeof resultado.detail === "string"
        ? resultado.detail
        : "No se pudo validar el Excel"
    )
  return resultado
}

export type ResumenCargaServicios = {
  id: number
  modelo: string
  version: number
  archivo: string
  estado: string
  servicios: {
    orden: number
    estado: string
    reserva_autocab_id?: string | null
    error_envio?: string | null
    grupo: string | null
    autocab?: Record<string, unknown> | null
    error_autocab?: string | null
    pasajeros: {
      fila: number
      nombre: string | null
      fecha: string | null
      hora: string | null
      origen: unknown
      destino: unknown
    }[]
  }[]
}

export async function guardarCargaServicios(
  modeloId: number,
  archivo: string,
  vista: VistaServicios,
  direcciones: Record<string, unknown>
): Promise<{ id: number }> {
  const response = await fetch(
    `/api/cargas/modelos/${modeloId}/servicios/guardar`,
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        archivo,
        version: vista.version,
        filas: vista.filas.map(({ numero, datos }) => ({ numero, datos })),
        direcciones: Object.fromEntries(
          Object.entries(direcciones).filter(([, valor]) => valor != null)
        ),
      }),
    }
  )
  const data = await response.json()
  if (!response.ok)
    throw new Error(
      typeof data.detail === "string"
        ? data.detail
        : "No se pudo guardar la carga"
    )
  return data
}

export async function consultarResumenServicios(
  modeloId: string,
  cargaId: string
): Promise<ResumenCargaServicios> {
  const response = await fetch(
    `/api/cargas/modelos/${modeloId}/servicios/${cargaId}`,
    { cache: "no-store" }
  )
  const data = await response.json()
  if (!response.ok)
    throw new Error(
      typeof data.detail === "string"
        ? data.detail
        : "No se pudo cargar el resumen"
    )
  return data
}

export type CargaPendiente = {
  id: number
  archivo: string
  version: number
  created_at: string
  servicios_pendientes: number
}

export async function listarCargasPendientes(
  modeloId: string
): Promise<CargaPendiente[]> {
  const response = await fetch(
    `/api/cargas/modelos/${modeloId}/servicios/pendientes`,
    { cache: "no-store" }
  )
  const data = await response.json()
  if (!response.ok)
    throw new Error(
      typeof data.detail === "string"
        ? data.detail
        : "No se pudieron consultar las cargas pendientes"
    )
  return data
}

export async function enviarCargaAutocab(
  modeloId: string,
  cargaId: string
): Promise<{
  enviados: number
  fallidos: number
  pendientes: number
  requiere_revision: boolean
}> {
  const response = await fetch(
    `/api/cargas/modelos/${modeloId}/servicios/${cargaId}/enviar`,
    { method: "POST" }
  )
  const data = await response.json()
  if (!response.ok)
    throw new Error(
      typeof data.detail === "string"
        ? data.detail
        : "No se pudo confirmar el envío"
    )
  return data
}

type CargaHistorica = {
  id: number
  modelo_id: number
  modelo: string
  archivo: string
  estado: string
  created_at: string
  version: number
}

export async function consultarHistorialCargas(antesDe: number): Promise<{
  cargas: CargaHistorica[]
  siguiente: number | null
}> {
  const respuesta = await fetch(
    `/api/cargas/modelos/historial?antes_de=${antesDe}`,
    {
      cache: "no-store",
    }
  )
  const datos = await respuesta.json()
  if (!respuesta.ok) {
    throw new Error(
      typeof datos.detail === "string"
        ? datos.detail
        : "No se pudo consultar el historial"
    )
  }
  return datos
}
