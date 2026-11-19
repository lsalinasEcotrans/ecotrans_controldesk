// app/dashboard/page.tsx
"use client"

import Link from "next/link"
import { useUser } from "@/components/user-provider"
import { appMenu, filtrarMenu } from "@/config/app-menu"
import { Badge } from "@/components/ui/badge"
import {
  HandshakeIcon,
  CoinsIcon,
  FileTextIcon,
  DatabaseIcon,
  HeadsetIcon,
  CalendarIcon,
  ChartPieIcon,
  WrenchIcon,
  GearIcon,
  FlaskIcon,
  ArrowRightIcon,
  ShieldCheckIcon,
  BuildingsIcon,
  HandWavingIcon,
} from "@phosphor-icons/react"

const ICONS: Record<string, React.ReactNode> = {
  Handshake: <HandshakeIcon className="size-5" />,
  HandCoins: <CoinsIcon className="size-5" />,
  FileCheck: <FileTextIcon className="size-5" />,
  Database: <DatabaseIcon className="size-5" />,
  Headset: <HeadsetIcon className="size-5" />,
  CalendarSync: <CalendarIcon className="size-5" />,
  FileChartPie: <ChartPieIcon className="size-5" />,
  Wrench: <WrenchIcon className="size-5" />,
  MonitorCog: <GearIcon className="size-5" />,
  FlaskConical: <FlaskIcon className="size-5" />,
}

function saludo() {
  const h = new Date().getHours()
  if (h < 12) return "Buenos días"
  if (h < 20) return "Buenas tardes"
  return "Buenas noches"
}

export default function HomePage() {
  const { user } = useUser()

  if (!user) return null

  const visibles = filtrarMenu(appMenu, user.permisos)

  const modulos = visibles.flatMap((grupo) =>
    (grupo.items || [])
      .filter((item) => item.url !== "#")
      .map((item) => ({
        ...item,
        grupoTitle: grupo.title,
        grupoIcon: grupo.icon,
      }))
  )

  const fecha = new Date().toLocaleDateString("es-CL", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
  })

  const iniciales = user.full_name
    .split(" ")
    .filter(Boolean)
    .map((n) => n[0])
    .slice(0, 2)
    .join("")
    .toUpperCase()

  return (
    <div className="space-y-8 p-6">
      {/* ─── Bienvenida ─────────────────────────────── */}
      <section className="flex flex-col gap-4 sm:flex-row sm:items-center">
        <div className="flex size-14 shrink-0 items-center justify-center rounded-full bg-muted text-lg font-semibold">
          {iniciales}
        </div>
        <div className="flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="text-2xl font-semibold">
              {saludo()}, {user.full_name.split(" ")[0]}
            </h1>
            <HandWavingIcon className="size-6 text-yellow-500" />
          </div>
          <p className="text-sm text-muted-foreground capitalize">{fecha}</p>
        </div>
      </section>

      {/* ─── Badges de perfil ───────────────────────── */}
      <div className="flex flex-wrap gap-2">
        {user.es_superusuario && (
          <Badge className="gap-1 bg-purple-100 text-purple-800 hover:bg-purple-100">
            <ShieldCheckIcon className="size-3" /> Superusuario
          </Badge>
        )}
        <Badge variant="outline">
          {user.api_externa ? "Autocab" : "Local"}
        </Badge>
        {user.departamento && (
          <Badge variant="secondary" className="gap-1">
            <BuildingsIcon className="size-3" /> {user.departamento}
          </Badge>
        )}
      </div>

      {/* ─── Módulos disponibles ────────────────────── */}
      {modulos.length > 0 && (
        <section>
          <h2 className="mb-3 text-lg font-semibold">Tus módulos</h2>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {modulos.map((mod) => {
              const icono = mod.grupoIcon ? (
                (ICONS[mod.grupoIcon] ?? <GearIcon className="size-5" />)
              ) : (
                <GearIcon className="size-5" />
              )

              const contenido = (
                <>
                  <div className="flex size-10 shrink-0 items-center justify-center rounded-md bg-muted text-muted-foreground transition-colors group-hover:bg-primary/10 group-hover:text-primary">
                    {icono}
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="text-xs text-muted-foreground">
                      {mod.grupoTitle}
                    </p>
                    <p className="truncate font-medium">{mod.title}</p>
                  </div>
                  <ArrowRightIcon className="mt-1 size-4 shrink-0 text-muted-foreground opacity-0 transition-opacity group-hover:opacity-100" />
                </>
              )

              const clases =
                "group flex items-start gap-3 rounded-lg border p-4 transition-colors hover:border-primary/50 hover:bg-muted/50"

              return mod.external ? (
                <a
                  key={mod.key}
                  href={mod.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className={clases}
                >
                  {contenido}
                </a>
              ) : (
                <Link key={mod.key} href={mod.url} className={clases}>
                  {contenido}
                </Link>
              )
            })}
          </div>
        </section>
      )}

      {/* ─── Mi cuenta ──────────────────────────────── */}
      <section>
        <h2 className="mb-3 text-lg font-semibold">Mi cuenta</h2>
        <div className="grid grid-cols-1 gap-4 rounded-lg border p-4 sm:grid-cols-2">
          <div>
            <p className="text-xs font-medium text-muted-foreground">Usuario</p>
            <p className="font-mono text-sm">{user.username}</p>
          </div>
          <div>
            <p className="text-xs font-medium text-muted-foreground">Correo</p>
            <p className="text-sm">{user.correo || "—"}</p>
          </div>
          <div>
            <p className="text-xs font-medium text-muted-foreground">
              Departamento
            </p>
            <p className="text-sm">{user.departamento || "—"}</p>
          </div>
          <div>
            <p className="text-xs font-medium text-muted-foreground">
              Tipo de cuenta
            </p>
            <p className="text-sm">
              {user.api_externa ? "Autocab (externo)" : "Local"}
            </p>
          </div>
        </div>
      </section>
    </div>
  )
}
