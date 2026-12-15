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
