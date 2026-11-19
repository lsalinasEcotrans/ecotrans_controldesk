// app/api/auth/forgot-password/route.ts
import { NextRequest, NextResponse } from "next/server"

const FASTAPI_URL = process.env.FASTAPI_URL || "http://localhost:8000"
const tenantId = process.env.TENANT_ID!
const clientId = process.env.CLIENT_ID!
const clientSecret = process.env.CLIENT_SECRET!
const userEmail = process.env.USER_EMAIL!
const INTRANET_URL = process.env.NEXTAUTH_URL || "http://localhost:3000"
const AUTOCAB_RESET_URL =
  process.env.AUTOCAB_RESET_URL ||
  "https://autocab.ecotranschile.cl/forgot-password"

/**
 * Obtiene un access token de Microsoft Graph con client_credentials.
 */
async function getAccessToken(): Promise<string> {
  const url = `https://login.microsoftonline.com/${tenantId}/oauth2/v2.0/token`

  const body = new URLSearchParams({
    client_id: clientId,
    client_secret: clientSecret,
    scope: "https://graph.microsoft.com/.default",
    grant_type: "client_credentials",
  })

  const res = await fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: body.toString(),
  })

  if (!res.ok) {
    const error = await res.text()
    throw new Error(`Token request failed: ${res.status} - ${error}`)
  }

  const data = await res.json()
  return data.access_token
}

/**
 * Envía un correo HTML usando Microsoft Graph.
 */
async function sendGraphEmail(to: string, subject: string, html: string) {
  const accessToken = await getAccessToken()

  const url = `https://graph.microsoft.com/v1.0/users/${userEmail}/sendMail`

  const res = await fetch(url, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${accessToken}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      message: {
        subject,
        body: { contentType: "HTML", content: html },
        toRecipients: [{ emailAddress: { address: to } }],
      },
      saveToSentItems: true,
    }),
  })

  if (!res.ok) {
    const error = await res.text()
    throw new Error(`Graph sendMail failed: ${res.status} - ${error}`)
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json()

    // 1. Pedir a FastAPI que valide y genere el token
    const res = await fetch(`${FASTAPI_URL}/intranet/auth/forgot-password`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
      cache: "no-store",
    })

    const data = await res.json()

    // 2. Si el backend nos pide enviar correo, lo hacemos
    if (res.ok && data.send_email) {
      if (data.email_type === "LOCAL") {
        const resetLink = `${INTRANET_URL}/reset-password?token=${data.token}`
        const html = `
          <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px;">
            <h2 style="color: #3C4442;">Recuperar contraseña</h2>
            <p>Recibimos una solicitud para restablecer tu contraseña.</p>
            <p style="margin: 30px 0;">
              <a href="${resetLink}"
                 style="display: inline-block; padding: 12px 24px; background-color: #16a34a; color: white; text-decoration: none; border-radius: 6px; font-weight: 600;">
                Restablecer contraseña
              </a>
            </p>
            <p style="color: #666; font-size: 14px;">Este enlace expira en 30 minutos.</p>
            <p style="color: #666; font-size: 14px;">Si no solicitaste este cambio, ignora este correo.</p>
          </div>
        `
        await sendGraphEmail(
          data.email_to,
          "Restablecer contraseña — Ecotrans",
          html
        )
      } else if (data.email_type === "EXTERNO") {
        const autocabLink = `${AUTOCAB_RESET_URL}?user=${data.id_api_externa}`
        const html = `
          <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px;">
            <h2 style="color: #3C4442;">Gestión de contraseña</h2>
            <p>Tu contraseña se gestiona directamente en Autocab.</p>
            <p style="margin: 30px 0;">
              <a href="${autocabLink}"
                 style="display: inline-block; padding: 12px 24px; background-color: #16a34a; color: white; text-decoration: none; border-radius: 6px; font-weight: 600;">
                Cambiar contraseña en Autocab
              </a>
            </p>
          </div>
        `
        await sendGraphEmail(
          data.email_to,
          "Gestión de contraseña — Autocab",
          html
        )
      }
    }

    // 3. Devolver respuesta genérica al frontend
    return NextResponse.json(data, { status: res.status })
  } catch (error: any) {
    console.error("Error forgot-password:", error)
    return NextResponse.json(
      { detail: "Error al procesar la solicitud" },
      { status: 500 }
    )
  }
}
