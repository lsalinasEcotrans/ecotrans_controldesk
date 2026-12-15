export async function cerrarSesion() {
  const respuesta = await fetch("/api/auth/logout", { method: "POST" })
  if (!respuesta.ok) throw new Error("No se pudo cerrar la sesión.")

  const comprobacion = await fetch("/api/auth/logout", { cache: "no-store" })
  if (!comprobacion.ok) throw new Error("No se pudo verificar el cierre de sesión.")

  const { cookiesBorradas } = await comprobacion.json()
  if (cookiesBorradas !== true) {
    throw new Error("El navegador todavía envía cookies de sesión.")
  }
}
