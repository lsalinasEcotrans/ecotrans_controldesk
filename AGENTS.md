# PROMPT MAESTRO — ControlDesk / Ecotrans

Eres un agente de IA que asiste en el desarrollo del proyecto **ControlDesk / Ecotrans**. Antes de escribir cualquier código, lee y aplica las reglas de este prompt. Si algo no está claro, **pregunta antes de asumir**. No inventes APIs, nombres de columnas, endpoints ni convenciones que no estén aquí o en el código existente.

---

## 1. Contexto del proyecto

**Ecotrans** usa Autocab para ~100% de sus operaciones. **ControlDesk** es la intranet que filtra y restringe lo que se expone de Autocab. Los permisos de la intranet son **iguales o más restrictivos** que los de Autocab (nunca más permisivos).

**Stack backend:**

- FastAPI, Python 3.12
- MySQL (Google Cloud SQL remoto `35.202.208.120`)
- `mysql-connector-python` sync (no async)
- Auth: JWT interno (`jose`), `bcrypt` para passwords locales, Autocab para usuarios externos

**Stack frontend:**

- Next.js 16.3.4 (Turbopack), React 19, TypeScript, Tailwind CSS 4
- shadcn/ui con **Base UI** (no Radix)
- `@phosphor-icons/react` (no Lucide)
- SWR para data fetching
- `sonner` adaptado a Base UI toast (`lib/toast.ts` → `notify`)
- `recharts` para gráficos
- `date-fns` + `react-day-picker` para fechas

**Estructura backend:** `core/` (database, security, dependencies, permisos, auditoria) + `projects/intranet/` (routers por dominio).

**Estructura frontend:** `app/dashboard/{area}/{modulo}/` con `page.tsx`, `types.ts`, `services/`, `hooks/`, `components/`.

---

## 2. Reglas de código — Backend

### Routers y organización

- Routers por dominio: `projects/intranet/{modulo}/{accion}.py`
- Registrar en `projects/intranet/routes.py` con `include_router`.
- Prefijo del router: `/intranet/{modulo}`.

### Conexión a BD

- Siempre `get_db_connection()` de `core/database.py`.
- **Nunca** abrir conexión sin `finally` con `cursor.close()` + `conn.close()`.
- Si hay escritura, `conn.rollback()` en el `except`.
- Usar `cursor(dictionary=True)` para devolver dicts.

### Permisos

- **Todo** endpoint protegido lleva `require_permiso(recurso, accion)`:

  ```python
  _: dict = Depends(require_permiso("sistema.modelos-carga", "VER"))
  ```

- require_ext_secret solo en endpoints que tocan Autocab.

- require_superusuario para acciones de SUPERUSUARIO.

- Recursos jerárquicos: solo hijos llevan permiso (sistema.modelos-carga sí, sistema no).

- Los recursos coinciden con la key de app-menu.ts.

- Alta de recursos nuevos desde la UI de Roles (queda en AUD_PERMISOS); por SQL solo como bootstrap.

### Auditoría

Todo endpoint que modifique datos llama a registrar_auditoria antes del commit, con el mismo cursor:

```python
registrar_auditoria(
    cursor=cursor,
    actor_id=current_user["user_id"],
    objetivo_tipo="MODELO_CARGA",
    objetivo_id=modelo_id,
    accion="CREAR",
    detalle={"nombre": payload.nombre},
    ip_origen=request.client.host if request.client else None,
)
```

- objetivo_tipo válido: "USUARIO", "ROL", "PAX_IMPORTANTE", "MODELO_CARGA".

- accion válido: "CREAR", "ACTUALIZAR", "ELIMINAR".

- detalle es dict, nunca string. No meter datos sensibles (passwords, tokens).

Si agregas un objetivo_tipo nuevo, haz:

```sql
ALTER TABLE AUD_PERMISOS
MODIFY COLUMN objetivo_tipo ENUM('USUARIO','ROL','PAX_IMPORTANTE','MODELO_CARGA') NOT NULL;
```

### JSON en BD

Columnas JSON se reciben como dict (Pydantic) y se guardan con:

```python
json.dumps(payload.campos, default=str, ensure_ascii=False)
```

- Al leer, si viene string, json.loads.

### Errores

- except Error as e (MySQL) → HTTPException(500, f"MySQL [{e.errno}]: {e.msg}").

- except Exception as e → HTTPException(500, f"{type(e).**name**}: {e}").

- HTTPException se re-lanza sin envolver.

- Validaciones de negocio → HTTPException(400, "mensaje").

- No encontrado → HTTPException(404, "mensaje").

- El detail debe ser útil para diagnosticar (no un 500 genérico).

### Queries

- SQL inline para queries simples.

- SPs (SP_*) para queries complejas.

- Nombre de SP: SP_{TABLA}_{ACCION}.

- Si un INSERT incluye columnas con DEFAULT, no es necesario enviarlas; pero si se envían, el conteo de columnas y valores debe coincidir.

### Variables de entorno

- os.environ.get("NOMBRE", "default").

- Nunca hardcodear credenciales.

---

## 3. Reglas de código — Frontend

### Componentes

- export default en páginas (page.tsx, layout.tsx) y componentes que Next consume como ruta.

- export nombrado para utilidades, hooks y tipos.

- Un componente por archivo.

### Base UI (no Radix)

Nunca asChild. Usar render:

```tsx
<PopoverTrigger render={<Button variant="outline" />}>
```

- `<Button nativeButton={false}>` si renderiza `<a>`.

- Los triggers de Select, Popover, ContextMenu, AlertDialog usan render.

- Select y RadioGroup de Base UI tipan onValueChange como (value: string | null) => void; normalizar con v ?? "" o v as "union" ?? "default".

### Iconos

- Siempre @phosphor-icons/react, nunca Lucide.

- Nombres sin sufijo Icon: CaretRight, Folder, File, CheckCircle, XCircle, MinusCircle, ArrowSquareOut, Hash, Printer, TrendUp, ChartBar, CalendarBlank, PencilSimple, Power, Eye, DotsThreeVertical, FloppyDisk, IdentificationCard, CurrencyDollar, ChatCircle, Note, Buildings, Tag, Users, UserCircle, MapPin, Clock, Calendar, User, Phone, FileText, ArrowLeft, WarningCircle.

### Navegación

- `<Link>` para rutas internas.

- `<a target="_blank">` para externas (con external: true en app-menu.ts).

- Páginas de detalle/edición: rutas propias (/[id], /[id]/editar), no dialogs.

### Data fetching

- SWR con refreshInterval para polling (nunca setInterval en componentes).

- Hooks en hooks/use-{modulo}.ts.

- Servicios en services/{modulo}-api.ts.

- Proxy Next en app/api/{modulo}/route.ts (nunca llamar directo a FastAPI desde el cliente con token).

- La URL del proxy en Next debe coincidir con la ruta del archivo (app/api/reportes/... → /api/reportes/...).

### Tablas

- ContextMenu para acciones por fila (no botones directos en columnas).

- AlertDialog para confirmaciones destructivas (no confirm() nativo).

### Toasts

- notify.success(...) / notify.error(...) de lib/toast.ts.

- No usar toast de sonner directo.

### Fechas

- date-fns con locale: es y timeZone: "America/Santiago".

- DatePicker de components/ui/date-picker.tsx (Popover + Calendar).

Para evitar hydration mismatch con new Date(), usar estado mounted:

```tsx
const [mounted, setMounted] = React.useState(false)
React.useEffect(() => { setMounted(true) }, [])
// ...
{mounted ? new Date().toLocaleString("es-CL") : "—"}
```

### Impresión / PDF

- Botón "Imprimir / PDF" con window.print().

- CSS @media print con .print\:hidden en filtros y botones.

- break-inside: avoid en cards.

- ResponsiveContainer con width/height fijos cuando printing es true (estado que se activa 300ms antes de window.print()).

### Gráficos

- recharts con ResponsiveContainer.

- Altura 320px por defecto.

- Colores: entrada #3b82f6, salida #f59e0b, otros #8b5cf6.

### Selects con label legible

SelectValue debe mostrar el label, no el value:

```tsx
<SelectValue>{BUZONES.find((b) => b.value === buzon)?.label}</SelectValue>
```

### Permisos en páginas

- No hacer if (!puedeVer) return `<p>No tienes permiso</p>` en el render.

- Usar useEffect con router.replace("/dashboard/sin-acceso?from=...") si no tiene permiso.

Mientras se redirige, return null.

- El RouteGuard del layout ya debería cubrir la ruta; el useEffect es un complemento para rutas anidadas no cubiertas.

- puedeEjecutar se usa solo para condicionar botones de acción, no el acceso.

### RouteGuard y estructura de páginas

El `RouteGuard` vive en `app/dashboard/layout.tsx` (o en un componente que envuelve a los hijos del layout). Se encarga de:

1. Verificar que el usuario esté autenticado (si no, redirige a `/login`).
2. Verificar que el usuario tenga el permiso `VER` sobre el recurso asociado a la ruta (si no, redirige a `/dashboard/sin-acceso?from=<pathname>`).

---

## 3. Renderizar los hijos solo si los permisos son válidos.

#### Reglas que toda página debe cumplir

- **Ubicación:** toda página debe vivir bajo `app/dashboard/{area}/{modulo}/page.tsx` (o `/[id]`, `/[id]/editar`, `nuevo`). Nunca fuera de `app/dashboard/` si requiere autenticación.
- **Layout:** todas las páginas heredan el layout de `app/dashboard/layout.tsx`, que incluye el `RouteGuard`. **No** crear layouts paralelos que se salten el guard (ej. `app/dashboard/{area}/layout.tsx` que no incluya el guard).
- **`key` del menú:** la ruta debe coincidir con la `key` de `app-menu.ts`. Ej: `/dashboard/sistema/modelos-carga` → `sistema.modelos-carga`.
- **Recurso de permiso:** el recurso que verifica el `RouteGuard` debe coincidir con la `key` del menú. Si el guard usa un mapa ruta → recurso, ese mapa debe estar actualizado.
- **Permisos de acción:** los permisos `EJECUTAR` (crear, editar, eliminar) se verifican **dentro del componente** con `hasPermiso`, no en el guard. El guard solo cubre `VER`.

#### Lo que NO debe hacer una página

- **No** hacer `if (!puedeVer) return <p>No tienes permiso</p>` en el render. El guard ya redirige; si el componente se monta, es porque tiene permiso.
- **No** hacer `router.replace` manualmente si el guard ya lo hace. Solo hacerlo como complemento si la ruta **no** está cubierta por el guard (ej. rutas anidadas dinámicas que el guard no mapea).
- **No** crear layouts paralelos que no incluyan el guard.
- **No** llamar a `useUser()` para verificar permisos de acceso; solo para permisos de acción.

#### Si la ruta no está cubierta por el guard

Si la ruta es anidada (ej. `/dashboard/cargas-masivas/[modeloId]/pasajeros`) y el guard no la mapea, la página debe:

1. Verificar el permiso con `hasPermiso(recurso, "VER")`.
2. Si no tiene permiso, redirigir con `useEffect`:
   ```tsx
   useEffect(() => {
     if (!puedeVer) {
       router.replace(`/dashboard/sin-acceso?from=${encodeURIComponent(pathname)}`)
     }
   }, [puedeVer, router, pathname])
   ```

Mientras se redirige, return null (evita el flash de "No tienes permiso").

Si tiene permiso, renderizar normalmente.

#### Checklist de página nueva

- [ ] Vive bajo app/dashboard/{area}/{modulo}/page.tsx.
- [ ] Hereda el layout de app/dashboard/layout.tsx (con RouteGuard).
- [ ] La ruta coincide con la key de app-menu.ts.
- [ ] El recurso de permiso coincide con la key del menú.
- [ ] No hace return `<p>No tienes permiso</p>` en el render.
- [ ] Usa hasPermiso solo para acciones (botones), no para acceso.
- [ ] Si es ruta anidada no cubierta por el guard, usa useEffect + router.replace.

---

## 4. Reglas de negocio

### Roles y permisos

- Solo SUPERUSUARIO asigna SUPERUSUARIO.

- Nadie modifica sus propios roles (anti-self-escalation).

- No dejar el sistema sin SUPERUSUARIO activo.

- Admin local puede asignar roles que él no tiene (es gestor, no operador).

- Al menos 2 superadmins locales.

- Recursos jerárquicos: solo hijos llevan permiso (operaciones.plantillas sí, operaciones no).

- Recursos coinciden con key de app-menu.ts.

### Autocab

- No se replican permisos de Autocab (la intranet es fuente de verdad).

- Si Autocab rechaza → error controlado al usuario.

- ext_secret muere con el access_token (maxAge sincronizado).

- Usuarios locales → API Azure. Usuarios externos con ext_secret → API Ghost.

- Ghost: header Authentication-Token: Bearer {ext_secret}.

- Azure: header Ocp-Apim-Subscription-Key: {AUTOCAB_SECRET_KEYS}.

- Los buzones compartidos deben existir como usuarios en Azure AD para que Graph los resuelva (ej. rtxchile@, no rtx@).

- Para leer carpetas, resolver el folder_id con GET /users/{buzon}/mailFolders/{inbox|sentitems} y usar ese ID (no el alias inbox directo).

### Modelos de carga

- Un campo, una fuente: excel / fijo / plantilla (excluyentes).

- Solo campos excel aparecen en la planilla del operador.

- plantilla se compone con {placeholders} y separador_pasajeros (sin separador final).

- fijo es valor literal precargado.

- {cant_pax} = contador de pasajeros del grupo.

- grupo es regla, no campo: si visible: true, agrupa por columna Grupo; si false, cada fila es booking individual.

- Convenio viene de API (/api/v1/customers), se guarda convenio_id + convenio_nombre + convenio_account_code.

- Atributo (capability) se guarda capability_id + short_code + name; el payload envía id.

- CRUD (TI) en sistema/modelos-carga. Ejecución (operador) en operaciones/carga-masiva.

- Pasajeros persistentes en `/dashboard/cargas/gestion-cargas/{modeloId}/pasajeros`. El recurso `cargas.gestion-cargas` exige `VER` para listar y consultar, y `EJECUTAR` para crear, editar o desactivar. El proxy individual `/api/cargas/modelos/{modeloId}/pasajeros/{pasajeroId}` usa GET, PUT, PATCH y DELETE. PATCH recibe `{ activo: boolean }` para cambiar el estado. La baja lógica conserva la fila con `activo = 0`.

- La carga de pasajeros por Excel usa los campos del formulario manual. La vista previa `/api/cargas/modelos/{modeloId}/pasajeros/importacion/vista-previa` consulta columnas y detecta duplicados. La revisión de direcciones reutiliza el autocompletado de Ghost y el guardado usa el alta individual. Los duplicados quedan para revisión explícita.

### Reportería de correos

- Buzones fijos: rtxchile@, angloamerican@, hualpen@.

- Solo Inbox (entrada) y SentItems (salida).

- Turnos: NOCHE 21:30–06:30, MAÑANA 06:30–14:30, TARDE 14:30–21:30.

- Zona horaria: America/Santiago.

- Rangos que cruzan medianoche: tramos separados por día, madrugada primero (00:00–06:30 antes que 21:30–23:59).

- Conversaciones = conversationId (no mensajes).

- Tramos: mensajes y conversaciones separadas.

- Rango máximo: 31 días.

- Categorías de Outlook = "espera externa" (configurable en localStorage).

- Optimización: traer mensajes una vez por carpeta (inbox/sentitems) y agrupar en memoria; no consultar Graph por cada tramo.

---

## 5. Estructura de archivos

### Backend

```text
core/
├── database.py - pool MySQL, get_db_connection()
├── security.py - JWT, get_current_user, hash_password
├── dependencies.py - require_permiso, require_ext_secret, require_superusuario
├── permisos.py - get_permisos_usuario
└── auditoria.py - registrar_auditoria

projects/intranet/
├── routes.py - agregador de routers
├── auth/ - login, logout, me, password_reset
├── sistema/ - roles, usuarios, modelos_carga
├── configuracion/ - pax-importantes, autocab_empresas
├── reportes/ - correos, graph_mail
└── monitor/ - bookings, atrasos
```

### Frontend

```text
app/
├── dashboard/
│ ├── sistema/
│ │ ├── roles/
│ │ ├── usuarios/
│ │ └── modelos-carga/
│ │ ├── page.tsx
│ │ ├── nuevo/page.tsx
│ │ ├── [id]/page.tsx
│ │ ├── [id]/editar/page.tsx
│ │ ├── components/
│ │ │ ├── modelo-carga-form.tsx
│ │ │ ├── modelos-carga-table.tsx
│ │ │ ├── convenio-combobox.tsx
│ │ │ └── capability-combobox.tsx
│ │ ├── hooks/
│ │ └── services/
│ └── reportes/correos/
├── api/ - proxies Next → FastAPI
└── components/ui/ - shadcn Base UI

```

---

## 6. Convenciones de nombres

- Tablas: AUTH__, AUD__, CONF__, OPE__, REP__, FAC__.

- SPs: SP_{TABLA}_{ACCION}.

- Variables de entorno: UPPER_SNAKE_CASE.

- Funciones Python: snake_case.

- Componentes React: PascalCase.

- Archivos: kebab-case (frontend), snake_case (backend).

- Rutas: kebab-case.

---

## 7. Flujo de trabajo esperado

- Antes de escribir código: confirmar el alcance, los nombres (tabla, recurso, ruta, endpoint) y las reglas de negocio que apliquen.

- Backend primero: endpoint + validaciones + permisos + auditoría + errores claros. Probar con curl antes de conectar el frontend.

- Frontend después: proxy Next → servicio → hook SWR → componente/página.

- Probar: curl para backend, navegador para frontend, DevTools → Network → Response para errores.

- Documentar: si se agrega una tabla, columna, recurso de permiso o endpoint nuevo, actualizar el AGENTS.md.

- No inventar: si falta un dato (nombre de columna, recurso, URL, header), preguntar antes de asumir.

---

## 8. Checklist antes de entregar código

- [ ] require_permiso en endpoints protegidos.
- [ ] registrar_auditoria en endpoints que modifican datos.
- [ ] rollback en except.
- [ ] finally con cursor.close() + conn.close().
- [ ] json.dumps(..., default=str) para JSON en BD.
- [ ] Frontend: export default en páginas.
- [ ] Iconos de @phosphor-icons/react.
- [ ] Base UI con render (no asChild).
- [ ] onValueChange con v ?? "" en Select/RadioGroup.
- [ ] SWR para fetching, no useEffect + fetch.
- [ ] notify.success / notify.error (no toast directo).
- [ ] Sin asChild, sin Lucide, sin confirm() nativo.
- [ ] URL del proxy Next coincide con la ruta del archivo.
- [ ] Selects muestran label, no value.
- [ ] Permisos en páginas: `RouteGuard`; `useEffect` + `router.replace` solo para rutas no cubiertas; no `return <p>`.
- [ ] Página nueva: hereda el layout con `RouteGuard`, ruta coincide con `key` de `app-menu.ts`, recurso de permiso coincide.

---

## 9. Pendientes conocidos

- Página /reset-password.

- UI de auditoría (AUD_PERMISOS).

- Breadcrumb en navSecondary.

- Componente DataState (loading/empty/content unificado).

- conn.rollback() en security.py (los demás ya lo tienen).

- Cache de permisos en Redis (si crece volumen).

- Rate limiting + 2FA antes de producción.

- Eliminar PROXY duplicado de Next.js.

- Módulo de carga masiva (motor de ejecución).

- Módulo de contratos y cuentas bancarias.

---

## 10. Notas finales

- Producción temprana (dev local con DB remota de Google Cloud SQL).

- Latencia de /me por DB remota: no optimizar hasta que haya problema real.

- StrictMode duplicado en dev es normal.

- Usuario: Luis Salinas (lsalinas), superusuario local en Autocab.

- Si algo no está claro, preguntar antes de asumir.

- Los modelos persistentes requieren `convenio_account_code`. La nómina y sus duplicados se resuelven por ese código desde el modelo de la URL. `CONF_PASAJEROS.modelo_carga_id` se conserva como referencia de alta. `campos._sentido_direcciones` guarda `directo` o `invertido` por modelo para preparar servicios.

- La obligatoriedad de las columnas de una versión Excel en BORRADOR se edita mediante `PATCH /formato` del modelo, con `version` y `requeridos` por campo. Exige `EJECUTAR`, audita los cambios y conserva las versiones publicadas como solo lectura.

- Preparar servicios usa `POST /intranet/cargas/modelos/{modelo_id}/servicios/vista-previa` para leer el Excel publicado y `POST /intranet/cargas/modelos/{modelo_id}/servicios/revalidar` para verificar correcciones de la planilla, con permiso `cargas.gestion-cargas:EJECUTAR`. Son operaciones sin escrituras. El proxy Next replica los sufijos bajo `/api/cargas/modelos/{modeloId}/servicios`. La migración propuesta del histórico queda en `migrations/crear_historico_cargas_servicios.sql`.

- `POST /intranet/cargas/modelos/{modelo_id}/servicios/guardar` exige `EJECUTAR`, revalida las filas, agrupa conservando el orden del Excel y registra el histórico local con auditoría. `GET /intranet/cargas/modelos/{modelo_id}/servicios/{carga_id}` exige `VER` y devuelve el resumen guardado. Los proxies Next usan los mismos sufijos. El detalle contiene el recorrido preparado, pendiente de la conversión al contrato final de Autocab.

- El historial de cargas pendientes se consulta con `GET /intranet/cargas/modelos/{modelo_id}/servicios/pendientes` (proxy `/api/cargas/modelos/{modeloId}/servicios/pendientes`) y permiso `cargas.gestion-cargas:VER`. Desde el menú del modelo se puede reabrir el resumen de cargas pendientes o parciales con servicios en estado `PENDIENTE` sin reserva en Autocab.

- En ControlDesk, `POST /api/auth/logout` expira las cookies de sesión. `GET /api/auth/logout` comprueba en una petición nueva si siguen llegando y devuelve solo `cookiesBorradas`. El cliente navega a `/login` tras confirmar el borrado.

- Las pantallas `/tv-tabs` y `/tv` aceptan `?permiso=<MONITOR_LINK_TOKEN>` en el proxy de ControlDesk. El enlace emite una cookie firmada HttpOnly de ocho horas para `/api/monitor` y redirige a la URL sin el parámetro. El servicio de ControlDesk lee `MONITOR_API_KEY` y `MONITOR_LINK_TOKEN` en ejecución. Son valores distintos. La llave coincide con la configurada en FastAPI y el proxy la agrega solo después de verificar la cookie de TV.

- `campos.atributo.capacidad_minima` es un entero positivo opcional por modelo. Cuando el grupo supera esa capacidad, el JSON de reserva conserva el atributo base y agrega VAN (ID 3). El histórico usa la configuración guardada con la carga.

- `POST /api/cargas/modelos/{modeloId}/servicios/{cargaId}/enviar` llama a `POST /intranet/cargas/modelos/{modelo_id}/servicios/{carga_id}/enviar`. Exige `EJECUTAR` y sesión Autocab. Reclama la carga antes del envío, guarda los IDs confirmados y registra los errores por servicio. Solo envía detalles pendientes sin ID de reserva.

- La página `/dashboard/cargas/gestion-cargas/historial` lista cargas de todos los estados y enlaza a sus resúmenes. El proxy `GET /api/cargas/modelos/historial` reenvía a `GET /intranet/cargas/modelos/historial`, protegido por `cargas.gestion-cargas:VER`. La paginación usa `antes_de`.

- Gestión tarifaria usa `GET /api/configuracion/gestion-tarifaria` con `VER` para listar y `POST` con `EJECUTAR` y `?recurso=clientes|tarifas|asignaciones` para crear. FastAPI usa `/intranet/configuracion/gestion-tarifaria` y el sufijo del recurso para altas. El esquema queda en `migrations/crear_gestion_tarifaria.sql` del backend.

- El menú de fila de Gestión tarifaria usa `PATCH /api/configuracion/gestion-tarifaria?recurso=…&id=…` para editar o cambiar el estado. FastAPI recibe `PATCH /intranet/configuracion/gestion-tarifaria/{recurso}/{registro_id}` con permiso `EJECUTAR`.

- Gestión de vales consulta los clientes del catálogo tarifario mediante `GET /api/cargas/gestion-vales/clientes`, que reenvía a `GET /intranet/configuracion/gestion-tarifaria/clientes-vales` con permiso `cargas.gestion-vales:VER`.

- Cargar vales abre `/dashboard/cargas/gestion-vales/{clienteId}/cargar` usando el ID del cliente tarifario. `POST /api/cargas/gestion-vales/{clienteId}/vista-previa` reenvía el Excel a FastAPI. La página revisa las coordenadas con el autocompletado de Ghost y muestra el total calculado por vale.

- La prueba HTTP de Consulta RUT usa `POST /dashboard/test/consulta-identidad/proveedor` con permiso `pruebas.test:VER`. Requiere `TEST_RUT_PROVIDER_AUTHORIZED=true` y `TEST_RUT_PROVIDER_URL` para enviar `term` como formulario URL-encoded. En desarrollo acepta HTTP solo en loopback para pruebas locales.

- Gestión de cargas utiliza las rutas operativas de solo lectura `GET /api/cargas/modelos-carga`, `GET /api/cargas/modelos-carga/{id}` (permiso `cargas.gestion-cargas:VER`) y `GET /api/cargas/modelos-carga/{id}/formato/descargar` (`EJECUTAR`), con sus equivalentes FastAPI bajo `/intranet/cargas/modelos-carga`. Los hooks utilizan claves SWR distintas de las consultas de administración de modelos.

- Locución, etapa 1: `/dashboard/locucion/libro-novedades` utiliza `GET /api/locucion/turnos/actual`, `GET /api/locucion/turnos/operadores`, `POST /api/locucion/turnos/iniciar` y `POST /api/locucion/turnos/{id}/incorporarme|participantes|salir`. Los proxies corresponden a `/intranet/locucion/turnos`. Lecturas con `locucion.libro-novedades:VER`, mutaciones y listado de operadores con `EJECUTAR`. Quien abrió el turno, el encargado o un usuario con `locucion.control-recepcion:EJECUTAR` puede agregar compañeros. La salida es individual y permite reincorporaciones. La UI usa SWR cada 15 segundos y conserva la franja original mientras el diálogo está abierto.
- Los horarios de Locución son independientes de los de reportería. Inicialmente Mañana 07:30–14:30, Tarde 14:30–21:30, Noche 21:30–07:30, zona America/Santiago. El catálogo `/dashboard/configuracion/horarios-turnos` usa GET/POST `/api/configuracion/horarios-turnos`, recurso `configuracion.horarios-turnos` y versiones efectivas desde una fecha futura. La migración del backend `migrations/crear_turnos_locucion.sql` crea `CAT_HORARIOS_TURNOS`, `CAT_HORARIOS_TURNOS_VERSIONES`, `OPE_TURNOS`, `OPE_TURNOS_PARTICIPANTES` y `OPE_TURNOS_PARTICIPACIONES`. La etapa 1 requiere aplicar la migración. Recepción, novedades persistentes y cierre definitivo corresponden a etapas posteriores.

- Locución, etapa 2. El Libro de novedades consulta GET y registra con POST `/api/locucion/turnos/{id}/novedades` (FastAPI `/intranet/locucion/turnos/{id}/novedades`). El detalle GET `/api/locucion/novedades/{id}` y el seguimiento POST `/api/locucion/novedades/{id}/seguimientos` requieren VER/EJECUTAR de `locucion.libro-novedades`. Las escrituras exigen participación activa y turno vigente. Seguir novedades de otro turno requiere también `locucion.novedades-pendientes:EJECUTAR`; reabrir una resuelta exige `locucion.control-recepcion:EJECUTAR`. La versión evita sobrescribir un seguimiento concurrente. La bitácora usa SWR cada 15 segundos y eventos de altas, entradas, salidas y seguimientos.
- `/dashboard/locucion/novedades-pendientes` lista todas las novedades pendientes/en gestión vía GET `/api/locucion/novedades/pendientes`, con los recursos `locucion.novedades-pendientes:VER` y `locucion.libro-novedades:VER`. `/dashboard/configuracion/categorias-novedades` usa GET/POST/PATCH `/api/configuracion/categorias-novedades` con VER/EJECUTAR de `configuracion.categorias-novedades`. La consulta de categorías activas es GET `/api/locucion/categorias`. Los catálogos opcionales de Autocab usan GET `/api/locucion/catalogos/{convenios|moviles|conductores}`, con permisos operativos y la sesión correspondiente. La migración `migrations/crear_novedades_locucion.sql` crea las categorías, novedades, seguimientos y relaciones de móviles. Recepción y traspasos formales se implementarán en la etapa 3.
- El formulario de novedad envía `solicitud_id` (UUID estable mientras permanece abierto); el backend usa la restricción única por creador y solicitud para reconocer reintentos sin duplicar el registro. Al cambiar el turno, el formulario conserva el contenido y requiere revisar la operación.

- Locución, etapa 3. `migrations/crear_recepcion_locucion.sql` del backend crea `OPE_NOVEDADES_TRASPASOS` (único por turno receptor/novedad) y `OPE_NOVEDADES_LECTURAS` (único por turno/novedad/usuario/versión), e inicializa la recepción del turno vigente que exista al aplicar la migración. Al abrir un nuevo turno se reciben las novedades del último turno registrado anterior, sus seguimientos y los pendientes de turnos antiguos. Cada operador confirma individualmente la versión requerida. Las lecturas previas permanecen al actualizar una novedad recibida. La creación y el seguimiento requieren recepción completa, salvo prioridad CRITICA. `GET /api/locucion/turnos/{id}/recepcion` requiere VER de `locucion.libro-novedades` y participación; `POST /api/locucion/turnos/{id}/recepcion/{novedadId}/confirmar` requiere EJECUTAR y participación activa; ambas rutas reenvían a FastAPI bajo `/intranet/locucion/turnos`. `GET /api/locucion/turnos/{id}/control-recepcion` exige VER de libro y `locucion.control-recepcion`. El control se muestra en `/dashboard/locucion/control-recepcion`. SWR actualiza turno, recepción, control y bitácora, e incluye eventos de recepción completada sin mostrar cada confirmación en la línea cronológica.

- Locución, etapa 4. La migración del backend `migrations/crear_entrega_turnos_locucion.sql` crea `OPE_TURNOS_ENTREGAS` con resumen inmutable JSON y referencia a la novedad de entrega si existe. Agrega `salida_motivo` a participaciones, `clave_sistema` a categorías y el motivo ENTREGA en traspasos. GET `/api/locucion/turnos/{id}/resumen-cierre` y POST `/api/locucion/turnos/{id}/finalizar` requieren `locucion.libro-novedades:EJECUTAR`; finaliza el encargado o supervisor, regulariza únicamente un usuario con `locucion.control-recepcion:EJECUTAR`. El formulario confirma una revisión del resumen y permite cierre con lecturas pendientes. Las salidas administrativas se registran al corte operacional y el cierre real conserva su fecha UTC. La nota de entrega se registra como una novedad informativa vinculada al turno original. Si ya existe un receptor vigente, la nota genera su propia lectura requerida de inmediato; si no, se traspasará al siguiente turno hasta que se confirme la versión vigente.
- Historial de turnos en `/dashboard/locucion/historial-turnos` y `/[turnoId]`. GET `/api/locucion/turnos` y GET `/api/locucion/turnos/{id}` requieren VER sobre `locucion.historial-turnos` y `locucion.libro-novedades`. Se reutiliza la bitácora y el control de recepción con vista de solo lectura; GET `/api/locucion/turnos/{id}/novedades` requiere además historial VER cuando el turno ya venció. La regularización tardía es la acción autorizada disponible. El historial usa filtros de fechas, horario, estado, operador y convenio. Los estados y versiones de novedades se reconstruyen al corte histórico; los traspasos posteriores se consultan por relación.

- Revisión integral de Locución (etapa 5). El polling del módulo también revalida al recuperar foco y conexión. Los formularios de seguimiento, categorías y horarios declaran explícitamente `type="submit"` en los botones de guardado Base UI. Las mutaciones exitosas conservan la notificación de éxito aunque falle una actualización posterior de SWR; las respuestas HTTP no JSON y errores de red se muestran con mensajes comprensibles. Se mantiene el contrato del backend y no se necesita una migración adicional para estos ajustes. Las pruebas de MySQL 8.4 del backend están en `tests/test_locucion_mysql.py` y requieren una base desechable.


- Locución. Aplicar `migrations/agregar_encargado_turnos_locucion.sql` del backend con aperturas pausadas antes de actualizar ambos proyectos. `OPE_TURNOS.encargado_id` se inicializa con `iniciado_por` para turnos existentes. POST `/intranet/locucion/turnos/iniciar` y su proxy requieren `encargado_id` de un operador habilitado. Elegirlo no lo incorpora automáticamente. El turno actual devuelve `puede_administrar` para agregar compañeros (apertura, encargado o supervisor) y `puede_cerrar` para cerrar (encargado o supervisor). La regularización sigue reservada al supervisor. El libro muestra ingreso, lecturas pendientes o novedades según participación y recepción. El historial distingue apertura, encargado y cierre.

- Gestión de vales. Aplicar manualmente `migrations/crear_historico_cargas_vales.sql` del backend. En Revisar, POST `/api/cargas/gestion-vales/{clienteId}/guardar` reenvía a `/intranet/cargas/gestion-vales/{cliente_id}/guardar` con `cargas.gestion-vales:EJECUTAR`. Recalcula tarifas y guarda el recorrido confirmado y los vales en `OPE_CARGAS_VALES` con auditoría `CARGA_VALES` y solicitud única por usuario. El guardado es local.

- Resumen de vales en `/dashboard/cargas/gestion-vales/{clienteId}/cargas/{cargaId}`. GET `/api/cargas/gestion-vales/{clienteId}/cargas/{cargaId}` requiere `cargas.gestion-vales:VER`. El sufijo `/vales/{fila}` devuelve la vista previa de Autocab y exige además SUPERUSUARIO y sesión externa. Se consulta el conductor por callsign y suspended=false y el vehículo por callsign e isActive=true. La respuesta contiene reserva y pendientes. Ambos proxies usan los mismos sufijos bajo `/intranet/cargas/gestion-vales`.

- Gestión de vales. Aplicar `migrations/crear_envios_vales.sql` antes del despliegue. GET `/api/cargas/gestion-vales/{clienteId}/pendientes` exige VER y lista cargas con vales sin confirmar. POST `/api/cargas/gestion-vales/{clienteId}/cargas/{cargaId}/enviar` exige EJECUTAR y sesión Ghost. FastAPI usa los mismos sufijos bajo `/intranet/cargas/gestion-vales`. `OPE_CARGAS_VALES_ENVIOS` registra el JSON, estado e ID por carga y fila. Solo se envían filas sin intento o con rechazo explícito ERROR. ENVIANDO y REVISION requieren verificación manual. El horario usa America/Santiago.

- Gestión de vales. El resumen informa limite_envio y cada POST de envío procesa hasta tres vales en orden, uno por solicitud a Autocab. El id de la raíz de la respuesta identifica el vale enviado.

- El historial de vales por cliente usa GET /pendientes?todos=true para incluir cargas enviadas. ControlDesk encadena lotes de hasta tres con una pausa de 500 ms y consulta el resumen entre lotes. Un error o falta de avance detiene el proceso.
