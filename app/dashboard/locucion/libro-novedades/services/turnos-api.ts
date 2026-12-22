export class ErrorTurno extends Error {
  constructor(
    public status: number,
    public detail: unknown
  ) {
    super(
      status >= 500
        ? "No se pudo conectar con el servicio de turnos. Intenta nuevamente."
        : typeof detail === "string"
          ? detail
          : "No se pudo completar la operación"
    )
  }
}

export async function consultarTurnos<T>(
  ruta: string,
  payload?: unknown
): Promise<T> {
  let res: Response
  try {
    res = await fetch(
      ruta,
      payload === undefined
        ? { cache: "no-store" }
        : {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            cache: "no-store",
            body: JSON.stringify(payload),
          }
    )
  } catch {
    throw new ErrorTurno(503, "Error de conexión")
  }

  let data
  try {
    data = await res.json()
  } catch {
    throw new ErrorTurno(
      res.ok ? 502 : res.status,
      "Respuesta inválida del servicio"
    )
  }
  if (!res.ok) throw new ErrorTurno(res.status, data?.detail)
  return data as T
}

export const TURNOS_API = "/api/locucion/turnos"
