export type GhostCoordinate = {
  latitude: number
  longitude: number
}

export type GhostSearchResult = {
  address: string
  placeID: string | null
  customAddressID?: number | null
  fullAddress?: {
    zone?: { id?: number | null } | null
    zoneId?: number | null
    coordinate?: GhostCoordinate | null
  } | null
}

export type GhostAutocompleteResponse = {
  searchResults: GhostSearchResult[]
}

export type GhostDetailsResponse = {
  zone?: { id?: number | null } | null
  zoneId?: number | null
  coordinate?: GhostCoordinate | null
}

export type DireccionGeorreferenciada = {
  direccion: string
  place_id: string | null
  custom_address_id: number | null
  zone_id?: number | null
  latitud: number
  longitud: number
}
