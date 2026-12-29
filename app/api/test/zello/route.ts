import { NextResponse } from "next/server"
import { createHmac } from "node:crypto"

export const runtime = "nodejs"
export const dynamic = "force-dynamic"

export async function GET() {
  const baseUrl = "https://ecotranschilesa.zellowork.com"
  const username = "admin"
  const password = "ecotrans8363"
  const apiKey = "OUJEV6AGWT74Z0RG9882GYB2TEY2MWRA"

  let sid: string | null = null
  let autenticado = false

  try {
    // 1. Obtener token
    const tokenResponse = await fetch(`${baseUrl}/user/gettoken`, {
      cache: "no-store",
    })

    const tokenData = await tokenResponse.json()

    if (tokenData.code !== "200") {
      return NextResponse.json({
        etapa: "gettoken",
        respuesta: tokenData,
      })
    }

    const token = tokenData.token
    sid = tokenData.sid

    // 2. Generar firma
    const apiMac = createHmac("sha256", apiKey)
      .update(`${username}:${token}`)
      .digest("hex")

    // 3. Autenticación
    const authResponse = await fetch(`${baseUrl}/user/auth?sid=${sid}`, {
      method: "POST",
      headers: {
        "Content-Type": "application/x-www-form-urlencoded",
      },
      body: new URLSearchParams({
        username,
        password,
        api_mac: apiMac,
      }).toString(),
      cache: "no-store",
      redirect: "manual",
    })

    const authData = await authResponse.json()

    if (authData.code !== "200") {
      return NextResponse.json({
        etapa: "auth",
        respuesta: authData,
      })
    }

    autenticado = true

    // 4. Consultar usuarios
    const usersResponse = await fetch(`${baseUrl}/user/get?sid=${sid}`, {
      method: "GET",
      cache: "no-store",
      redirect: "manual",
    })

    const usersData = await usersResponse.json()

    // 5. Consultar historial SIN FILTROS
    const historyResponse = await fetch(
      `${baseUrl}/history/getmetadata?sid=${sid}`,
      {
        method: "POST",
        headers: {
          "Content-Type": "application/x-www-form-urlencoded",
          Accept: "application/json",
        },
        body: "",
        cache: "no-store",
        redirect: "manual",
      }
    )

    const historyData = await historyResponse.json()

    // 6. Mostrar resultados
    return NextResponse.json({
      autenticacion: authData,
      usuarios: {
        http_status: usersResponse.status,
        code: usersData.code,
        status: usersData.status,
        cantidad: usersData.users?.length ?? 0,
      },
      historial: {
        http_status: historyResponse.status,
        respuesta: historyData,
      },
    })
  } catch (error) {
    return NextResponse.json({
      error: String(error),
    })
  } finally {
    // 7. Cerrar sesión
    if (sid && autenticado) {
      await fetch(`${baseUrl}/user/logout?sid=${sid}`, {
        method: "GET",
        cache: "no-store",
      }).catch(() => null)
    }
  }
}
