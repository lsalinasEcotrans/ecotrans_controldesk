import type {
  GhostCoordinate,
  GhostSearchResult,
  GhostAutocompleteResponse,
  GhostDetailsResponse,
  DireccionGeorreferenciada,
} from "./types"

async function ghostFetch<T>(url: string): Promise<T> {
  const response = await fetch(url, {
    method: "GET",
    cache: "no-store",
    credentials: "same-origin",
  })

  if (!response.ok) {
    const error = await response.json().catch(() => null)

    throw new Error(
      typeof error?.detail === "string"
        ? error.detail
        : "Error consultando Autocab"
    )
  }

  return response.json()
}

export async function fetchGhostAutocomplete(
  text: string
): Promise<GhostAutocompleteResponse> {
  const params = new URLSearchParams({
    text: text.trim(),
  })

  return ghostFetch<GhostAutocompleteResponse>(
    `/api/ghost/autocomplete?${params.toString()}`
  )
}

export async function fetchGhostDetails(
  placeID: string
): Promise<GhostDetailsResponse> {
  const params = new URLSearchParams({
    placeID,
  })

  return ghostFetch<GhostDetailsResponse>(
    `/api/ghost/details?${params.toString()}`
  )
}

export function coordenadasValidas(
  coordinate?: GhostCoordinate | null
): coordinate is GhostCoordinate {
  if (!coordinate) return false

  const { latitude, longitude } = coordinate

  return (
    Number.isFinite(latitude) &&
    Number.isFinite(longitude) &&
    latitude >= -90 &&
    latitude <= 90 &&
    longitude >= -180 &&
    longitude <= 180 &&
    !(latitude === 0 && longitude === 0)
  )
}

export async function resolverDireccion(
  suggestion: GhostSearchResult,
  incluirZona = false
): Promise<DireccionGeorreferenciada> {
  let coordinate = suggestion.fullAddress?.coordinate
  let zona = suggestion.fullAddress?.zone?.id ?? suggestion.fullAddress?.zoneId

  // Consultar Details únicamente si es necesario.

  if (!coordenadasValidas(coordinate) && suggestion.placeID) {
    const details = await fetchGhostDetails(suggestion.placeID)

    coordinate = details.coordinate
    zona = details.zone?.id ?? details.zoneId ?? zona
  }

  if (!coordenadasValidas(coordinate)) {
    throw new Error("No fue posible obtener las coordenadas de la dirección")
  }

  return {
    direccion: suggestion.address,
    place_id: suggestion.placeID ?? null,
    custom_address_id: suggestion.customAddressID ?? null,
    ...(incluirZona && { zone_id: zona ?? null }),
    latitud: coordinate.latitude,
    longitud: coordinate.longitude,
  }
}

export async function confirmarDireccionesAutomaticamente(
  puntos: Iterable<{ clave: string; texto: string }>,
  incluirZona = false
): Promise<Record<string, DireccionGeorreferenciada>> {
  const confirmadas: Record<string, DireccionGeorreferenciada> = {}
  const consultas = new Map<string, DireccionGeorreferenciada | null>()
  const normalizar = (texto: string) =>
    texto.trim().replace(/\s+/g, " ").toLocaleLowerCase("es-CL")

  for (const { clave, texto } of puntos) {
    const buscada = normalizar(texto)
    if (buscada.length < 3) continue

    if (!consultas.has(buscada)) {
      let confirmada = null
      try {
        const { searchResults } = await fetchGhostAutocomplete(texto.trim())
        const exactas = searchResults.filter(
          (direccion) =>
            direccion.customAddressID != null &&
            normalizar(direccion.address) === buscada
        )
        if (
          exactas.length === 1 &&
          coordenadasValidas(exactas[0].fullAddress?.coordinate)
        ) {
          confirmada = await resolverDireccion(exactas[0], incluirZona)
        } else if (searchResults.length === 1) {
          const [sugerencia] = searchResults
          if (sugerencia.customAddressID == null && sugerencia.placeID) {
            confirmada = await resolverDireccion(
              {
                ...sugerencia,
                fullAddress: null,
              },
              incluirZona
            )
          }
        }
      } catch {
        // La dirección queda disponible para revisión manual.
      }
      consultas.set(buscada, confirmada)
    }

    const confirmada = consultas.get(buscada)
    if (confirmada) confirmadas[clave] = confirmada
  }
  return confirmadas
}
