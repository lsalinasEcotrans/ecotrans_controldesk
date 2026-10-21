// config/app-menu.ts

export type AppMenuItem = {
  key: string
  title: string
  url: string
  icon?: string
  external?: boolean
  enabled?: boolean
  items?: AppMenuItem[]
}

export const appMenu: AppMenuItem[] = [
  // ─────────────────────────────────────────────
  // OPERACIONES
  // ─────────────────────────────────────────────
  {
    key: "operaciones",
    title: "Operaciones",
    url: "#",
    icon: "Handshake",
    enabled: false,
    items: [
      {
        key: "operaciones.plantillas",
        title: "Plantillas",
        url: "/dashboard/operaciones/plantillas",
      },
      {
        key: "operaciones.ingresos",
        title: "Ingresos",
        url: "/dashboard/operaciones/ingresos",
      },
      {
        key: "operaciones.seguros",
        title: "Seguros",
        url: "/dashboard/operaciones/seguros",
      },
      {
        key: "operaciones.inspecciones",
        title: "Inspecciones",
        url: "/dashboard/operaciones/inspecciones",
      },
      {
        key: "operaciones.calendario",
        title: "Calendario Inspecciones",
        url: "/dashboard/operaciones/calendario",
      },
    ],
  },

  // ─────────────────────────────────────────────
  // CONTABILIDAD
  // ─────────────────────────────────────────────
  {
    key: "contabilidad",
    title: "Contabilidad",
    url: "#",
    icon: "HandCoins",
    enabled: false,
    items: [
      {
        key: "contabilidad.general",
        title: "General",
        url: "#",
      },
    ],
  },

  // ─────────────────────────────────────────────
  // FACTURACIÓN
  // ─────────────────────────────────────────────
  {
    key: "facturacion",
    title: "Facturación",
    url: "#",
    icon: "FileCheck",
    enabled: false,
    items: [
      {
        key: "facturacion.general",
        title: "General",
        url: "#",
      },
    ],
  },

  // ─────────────────────────────────────────────
  // SISTEMA DE CARGAS
  // ─────────────────────────────────────────────
  {
    key: "cargas",
    title: "Sistema de Cargas",
    url: "#",
    icon: "Database",
    enabled: false,
    items: [
      {
        key: "cargas.banco-chile",
        title: "Banco de Chile",
        url: "#",
      },
      {
        key: "cargas.servicios",
        title: "Carga Servicios",
        url: "/dashboard/cargas-masivas",
      },
    ],
  },

  // ─────────────────────────────────────────────
  // LOCUCIÓN
  // ─────────────────────────────────────────────
  {
    key: "locucion",
    title: "Locución",
    url: "#",
    icon: "Headset",
    enabled: false,
    items: [
      {
        key: "locucion.correos",
        title: "Correos",
        url: "/dashboard/correos",
      },
      {
        key: "locucion.cuadro-pcm",
        title: "Cuadro PCM",
        url: "/dashboard/locucion/cuadropcm",
      },
      {
        key: "locucion.owa-correo",
        title: "OWA Correo",
        url: "/owacorreo",
        external: true,
      },
    ],
  },

  // ─────────────────────────────────────────────
  // SERVICIOS AUTÓNOMOS
  // ─────────────────────────────────────────────
  {
    key: "servicios-autonomos",
    title: "Servicios Autónomos",
    url: "#",
    icon: "CalendarSync",
    enabled: false,
    items: [
      {
        key: "servicios-autonomos.anglo-american",
        title: "Anglo American",
        url: "/dashboard/mantenedor/angloamerican",
      },
    ],
  },

  // ─────────────────────────────────────────────
  // REPORTES
  // ─────────────────────────────────────────────
  {
    key: "reportes",
    title: "Reportes",
    url: "#",
    icon: "FileChartPie",
    enabled: false,
    items: [
      {
        key: "reportes.cuadro-pcm",
        title: "Cuadro PCM",
        url: "/dashboard/reportes/cuadropcm",
      },
      {
        key: "reportes.indicadores",
        title: "Indicadores Desempeño",
        url: "/dashboard/reportes/indicadores",
      },
    ],
  },

  // ─────────────────────────────────────────────
  // TALLER
  // ─────────────────────────────────────────────
  {
    key: "taller",
    title: "Taller",
    url: "#",
    icon: "Wrench",
    enabled: false,
    items: [
      {
        key: "taller.ots",
        title: "OTs",
        url: "#",
      },
      {
        key: "taller.presupuestos",
        title: "Presupuestos",
        url: "#",
      },
    ],
  },

  // ─────────────────────────────────────────────
  // SISTEMA
  // ─────────────────────────────────────────────
  {
    key: "sistema",
    title: "Sistema",
    url: "#",
    icon: "MonitorCog",
    enabled: true,
    items: [
      {
        key: "sistema.usuarios",
        title: "Usuarios",
        url: "/dashboard/sistema/usuarios",
      },
      {
        key: "sistema.roles",
        title: "Roles",
        url: "/dashboard/sistema/roles",
      },
    ],
  },

  // ─────────────────────────────────────────────
  // PRUEBAS
  // ─────────────────────────────────────────────
  {
    key: "pruebas",
    title: "Pruebas",
    url: "#",
    icon: "FlaskConical",
    enabled: true,
    items: [
      {
        key: "pruebas.test",
        title: "Test",
        url: "/dashboard/test",
      },
    ],
  },
]

/**
 * Filtra el menú según los permisos del usuario y el flag `enabled`.
 *
 * Reglas:
 * - `enabled === false` → oculto siempre (control de desarrollo)
 * - Item hoja visible ⟺ tiene "VER" sobre su `key`
 * - Grupo visible ⟺ tiene al menos un hijo visible
 *   (el padre no tiene permiso propio)
 * - Si el grupo queda vacío, se omite entero
 */
export function filtrarMenu(
  menu: AppMenuItem[],
  permisos: Record<string, string[]>
): AppMenuItem[] {
  const resultado: AppMenuItem[] = []

  for (const item of menu) {
    // ⛔ Deshabilitado explícitamente → no se muestra, sin importar permisos
    if (item.enabled === false) continue

    // ─── Caso A: item con hijos (grupo) ─────────────────
    if (item.items && item.items.length > 0) {
      const hijosVisibles = filtrarMenu(item.items, permisos)

      if (hijosVisibles.length > 0) {
        resultado.push({ ...item, items: hijosVisibles })
      }
      // si no quedan hijos visibles → se omite el grupo
    }

    // ─── Caso B: item hoja ──────────────────────────────
    else {
      const acciones = permisos[item.key]
      if (acciones?.includes("VER")) {
        resultado.push(item)
      }
    }
  }

  return resultado
}
