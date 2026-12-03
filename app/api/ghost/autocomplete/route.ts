import { NextResponse } from "next/server"
import { cookies } from "next/headers"

export async function GET(req: Request) {
  try {
    const { searchParams } = new URL(req.url)
    const text = searchParams.get("text")

    if (!text) {
      return NextResponse.json(
        { detail: "Parámetro text requerido" },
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

    const url = `https://ghost-main-static-b7ec98c880a54ad5a4782393902a32a2.ghostapi.app:29003/api/ghost/v2/autocomplete?companyID=1&text=${encodeURIComponent(text)}`

    const response = await fetch(url, {
      method: "GET",
      headers: {
        "Content-Type": "application/json",
        "Authentication-Token": `Bearer ${token}`,
      },
      cache: "no-store",
      redirect: "error",
    })

    if (!response.ok) {
      return NextResponse.json(
        { detail: "Error consultando Autocab" },
        { status: response.status }
      )
    }

    const data = await response.json()

    return NextResponse.json(data)
  } catch {
    return NextResponse.json(
      { detail: "Error consultando Autocab" },
      { status: 500 }
    )
  }
}
