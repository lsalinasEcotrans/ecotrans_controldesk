import { createHmac, timingSafeEqual } from "node:crypto"

export const MONITOR_COOKIE = "monitor_session"
export const MONITOR_SESSION_SECONDS = 8 * 60 * 60

function configuracionMonitor() {
  const llave = process.env.MONITOR_API_KEY
  const enlace = process.env.MONITOR_LINK_TOKEN
  if (!llave || !enlace || llave === enlace) return null
  return { llave, enlace }
}

function coincide(a: string, b: string) {
  const primero = Buffer.from(a)
  const segundo = Buffer.from(b)
  return primero.length === segundo.length && timingSafeEqual(primero, segundo)
}

function firmaMonitor(llave: string, enlace: string, vence: number) {
  return createHmac("sha256", llave)
    .update(JSON.stringify(["monitor-session", enlace, vence]))
    .digest("base64url")
}

export function emitirSesionMonitor(permiso: string) {
  const config = configuracionMonitor()
  if (!config || !coincide(permiso, config.enlace)) return null

  const vence = Math.floor(Date.now() / 1000) + MONITOR_SESSION_SECONDS
  return `${vence}.${firmaMonitor(config.llave, config.enlace, vence)}`
}

export function llaveDeSesionMonitor(sesion: string | undefined) {
  if (!sesion || !/^\d{1,12}\.[\w-]{43}$/.test(sesion)) return null

  const [expiracion, firma] = sesion.split(".")
  const vence = Number(expiracion)
  const config = configuracionMonitor()
  if (!config || vence <= Math.floor(Date.now() / 1000)) return null

  return coincide(firma, firmaMonitor(config.llave, config.enlace, vence))
    ? config.llave
    : null
}
