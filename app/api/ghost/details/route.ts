import { NextResponse } from "next/server"
import { cookies } from "next/headers"

export async function GET(req: Request) {
  try {
    const { searchParams } = new URL(req.url)
    const placeID = searchParams.get("placeID")

    if (!placeID) {
      return NextResponse.json(
        { detail: "Parámetro placeID requerido" },
        { status: 400 }
      )
    }

    const cookieStore = await cookies()
    const token = cookieStore.get("ext_secret")?.value

    if (!token) {
      return NextResponse.json(
        { detail: "Token no encontrado" },
        { status: 401 }
      )
    }

    const url = `https://ghost-main-static-b7ec98c880a54ad5a4782393902a32a2.ghostapi.app:29003/api/ghost/v2/autocomplete/details?placeID=${encodeURIComponent(placeID)}`

    const response = await fetch(url, {
      method: "GET",
      headers: {
        "Content-Type": "application/json",
        "Authentication-Token": token,
      },
      cache: "no-store",
      redirect: "error",
    })

    if (!response.ok) {
      return NextResponse.json(
        { detail: "Error consultando details Autocab" },
        { status: response.status }
      )
    }

    const data = await response.json()

    return NextResponse.json(data)
  } catch {
    return NextResponse.json(
      { detail: "Error consultando details Autocab" },
      { status: 500 }
    )
  }
}
