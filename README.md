# ControlDesk | Ecotrans Chile

Plataforma interna de gestión operativa, administración y reportería de Ecotrans Chile S.A.

## Descripción

ControlDesk es una intranet corporativa diseñada para centralizar herramientas de gestión, complementar las funcionalidades de Autocab y optimizar los procesos internos de Ecotrans Chile.

La plataforma permite administrar el acceso a la información mediante roles y permisos, automatizar procesos operativos y disponer de herramientas de monitoreo y reportería.

## Objetivos

- Centralizar las herramientas de gestión interna.
- Reducir las tareas manuales y repetitivas.
- Mejorar la visibilidad de las operaciones.
- Controlar el acceso a los recursos del sistema.
- Mantener la trazabilidad de las acciones administrativas.
- Integrar servicios externos mediante APIs.

## Stack tecnológico

| Capa                  | Tecnologías                                         |
| --------------------- | --------------------------------------------------- |
| Frontend              | Next.js 16, React 19, TypeScript                    |
| Interfaz              | Tailwind CSS 4, shadcn/ui (Base UI), Phosphor Icons |
| Datos y visualización | SWR, Recharts                                       |
| Backend               | Python 3.12, FastAPI                                |
| Base de datos         | MySQL, Google Cloud SQL                             |
| Autenticación         | JWT, bcrypt, Autocab                                |
| Integraciones         | Autocab, Microsoft Graph                            |

## Arquitectura

```mermaid
flowchart TD
    U[Usuarios] --> F[ControlDesk - Next.js]
    F --> P[Proxy API - Next.js]
    P --> B[Backend - FastAPI]
    B --> D[(MySQL)]
    B --> A[Autocab API]
    B --> G[Microsoft Graph]
```

El frontend consume los endpoints del backend mediante los proxies de Next.js. El backend centraliza las reglas de negocio, la autenticación, los permisos, la auditoría y las integraciones externas.

## Módulos del sistema

| Área          | Funcionalidades                                       |
| ------------- | ----------------------------------------------------- |
| Sistema       | Usuarios, roles, permisos y modelos de carga          |
| Configuración | Pasajeros importantes y empresas de Autocab           |
| Operaciones   | Configuración de cargas masivas de servicios          |
| Monitores     | Servicios pendientes y atrasos operativos             |
| Reportería    | Métricas de recepción y envío de correos corporativos |

### Funcionalidades en desarrollo o planificadas

- Motor de ejecución de cargas masivas.
- Gestión de contratos y cuentas bancarias.
- Interfaz de auditoría.
- Recuperación de contraseña.
- Mejoras de seguridad y control de acceso.

## Estructura de los proyectos

### Frontend

```text
app/
├── api/                 # Proxies hacia FastAPI
└── dashboard/           # Páginas de la intranet
    ├── sistema/
    └── reportes/
components/              # Componentes reutilizables
lib/                     # Utilidades compartidas
```

### Backend

```text
core/
├── database.py
├── security.py
├── dependencies.py
├── permisos.py
└── auditoria.py
projects/
└── intranet/
    ├── routes.py
    ├── auth/
    ├── sistema/
    ├── configuracion/
    ├── reportes/
    └── monitor/
```

## Desarrollo local

### Requisitos

- Node.js compatible con la versión de Next.js del proyecto.
- npm.
- Python 3.12.
- Acceso autorizado a una base de datos MySQL de desarrollo.
- Credenciales de integración para los módulos que las requieran.

### Frontend

Desde la raíz del repositorio frontend:

```bash
npm ci
npm run dev
```

Dirección local habitual: `http://localhost:3000`.

### Backend

Desde la raíz del repositorio backend:

```bash
python -m venv .venv
```

Activar el entorno virtual en macOS o Linux:

```bash
source .venv/bin/activate
```

En Windows (PowerShell):

```powershell
.venv\Scripts\Activate.ps1
```

Instalar dependencias e iniciar el servidor:

```bash
pip install -r requirements.txt
uvicorn main:app --reload --port 8000
```

Dirección local: `http://localhost:8000`.

Documentación interactiva de FastAPI, si está habilitada: `http://localhost:8000/docs`.

## Configuración y seguridad

Configurar las variables de entorno de cada repositorio antes de iniciar los servicios. Consultar `.env.example` si está disponible o solicitar la configuración al equipo TI.

- No versionar archivos `.env`, credenciales, tokens ni claves de API.
- Mantener separados los entornos de desarrollo y producción.
- Aplicar permisos iguales o más restrictivos que los de Autocab.
- Registrar las modificaciones administrativas mediante los mecanismos de auditoría del sistema.

## Estándares de desarrollo

Las convenciones técnicas, reglas de negocio y criterios de implementación se documentan en [AGENTS.md](./AGENTS.md).

Los cambios deben respetar la arquitectura existente, incorporar las validaciones correspondientes y probarse antes de su integración.

## Estado del proyecto

Proyecto interno en desarrollo y evolución continua.

## Mantenimiento

**Departamento de Tecnologías de la Información — Ecotrans Chile S.A.**

Proyecto de uso interno corporativo.
