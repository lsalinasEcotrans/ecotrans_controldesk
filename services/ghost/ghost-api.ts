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
  suggestion: GhostSearchResult
): Promise<DireccionGeorreferenciada> {
  let coordinate = suggestion.fullAddress?.coordinate

  // Consultar Details únicamente si es necesario.

  if (!coordenadasValidas(coordinate) && suggestion.placeID) {
    const details = await fetchGhostDetails(suggestion.placeID)

    coordinate = details.coordinate
  }

  if (!coordenadasValidas(coordinate)) {
    throw new Error("No fue posible obtener las coordenadas de la dirección")
  }

  return {
    direccion: suggestion.address,
    place_id: suggestion.placeID ?? null,
    custom_address_id: suggestion.customAddressID ?? null,
    latitud: coordinate.latitude,
    longitud: coordinate.longitude,
  }
}
