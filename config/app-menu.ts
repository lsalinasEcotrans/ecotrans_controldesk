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
        key: "operaciones.ingresos",
        title: "Ingreso de flota",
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
        title: "Próximas revisiones",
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
    title: "Cargas Masivas",
    url: "#",
    icon: "Database",
    enabled: true,
    items: [
      {
        key: "cargas.gestion-vales",
        title: "Gestión de Vales",
        url: "/dashboard/cargas/gestion-vales",
      },
      {
        key: "cargas.gestion-cargas",
        title: "Gestión de Cargas",
        url: "/dashboard/cargas/gestion-cargas",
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
    enabled: true,
    items: [
      {
        key: "locucion.libro-novedades",
        title: "Libro novedades",
        url: "/dashboard/locucion/libro-novedades",
      },
      {
        key: "locucion.novedades-pendientes",
        title: "Novedades pendientes",
        url: "/dashboard/locucion/novedades-pendientes",
      },
      {
        key: "locucion.historial-turnos",
        title: "Historial turnos",
        url: "/dashboard/locucion/historial-turnos",
      },
      {
        key: "locucion.control-recepcion",
        title: "Control recepción",
        url: "/dashboard/locucion/control-recepcion",
      },
      // {
      //   key: "locucion.cuadro-pcm",
      //   title: "Cuadro PCM",
      //   url: "/dashboard/locucion/cuadropcm",
      // },
      // {
      //   key: "locucion.owa-correo",
      //   title: "OWA Correo",
      //   url: "/owacorreo",
      //   external: true,
      // },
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
    enabled: true,
    items: [
      // {
      //   key: "reportes.cuadro-pcm",
      //   title: "Cuadro PCM",
      //   url: "/dashboard/reportes/cuadropcm",
      // },
      // {
      //   key: "reportes.indicadores",
      //   title: "Indicadores Desempeño",
      //   url: "/dashboard/reportes/indicadores",
      // },
      {
        key: "reportes.correos",
        title: "Reporte Correos",
        url: "/dashboard/reportes/correos",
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
  // Documentos
  // ─────────────────────────────────────────────
  {
    key: "documentos",
    title: "Documentos",
    url: "#",
    icon: "Files",
    enabled: false,
    items: [
      {
        key: "documentos.plantillas",
        title: "Plantillas",
        url: "/dashboard/documentos/plantillas",
      },
    ],
  },

  // ─────────────────────────────────────────────
  // MONITORES
  // ─────────────────────────────────────────────
  {
    key: "monitores",
    title: "Monitores",
    url: "#",
    icon: "Monitor",
    enabled: true,
    items: [
      {
        key: "monitores.servicios-pendientes",
        title: "Serv. Pendientes",
        url: "/monitores/servicios-pendientes",
        external: true,
      },
      {
        key: "monitores.servicios-atrasados",
        title: "Serv. Atrasados",
        url: "/monitores/servicios-atrasados",
        external: true,
      },
    ],
  },

  // ─────────────────────────────────────────────
  // CONFIGURACIONES
  // ─────────────────────────────────────────────
  {
    key: "configuracion",
    title: "Configuración",
    url: "#",
    icon: "MonitorCog",
    enabled: true,
    items: [
      {
        key: "configuracion.pax-importantes",
        title: "PAX Importantes",
        url: "/dashboard/configuracion/pax-importantes",
      },
      {
        key: "configuracion.gestion-tarifaria",
        title: "Gestión Tarifaria",
        url: "/dashboard/configuracion/gestion-tarifaria",
      },
      {
        key: "configuracion.horarios-turnos",
        title: "Horarios turnos",
        url: "/dashboard/configuracion/horarios-turnos",
      },
      {
        key: "configuracion.categorias-novedades",
        title: "Categorías novedades",
        url: "/dashboard/configuracion/categorias-novedades",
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
    icon: "CPU",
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
      {
        key: "sistema.modelos-carga",
        title: "Modelos de carga",
        url: "/dashboard/sistema/modelos-carga",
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
