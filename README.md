# SIMEC Dashboard

Sistema de administración y métricas para el chatbot de WhatsApp de SIMEC, integrado con n8n + Google Gemini.

> Proyecto desarrollado como Experiencia Recepcional para la Licenciatura en Ingeniería en Tecnologías Computacionales — Universidad Veracruzana, Facultad de Ingeniería en Electrónica y Comunicaciones (FIEC), Poza Rica – Tuxpan.

---

## 📋 Descripción

El sistema completo está compuesto por tres piezas que comparten una base de datos PostgreSQL:

1. **Bot de WhatsApp en n8n** — recibe mensajes, los procesa con un agente LangChain + Gemini, y persiste cada interacción en la BD.
2. **Dashboard web (este repositorio)** — interfaz para administrar el bot y visualizar métricas.
3. **Base de datos PostgreSQL** — almacena conversaciones, mensajes, configuración, base de conocimiento, leads y bitácora de auditoría.

## 🏗️ Arquitectura

```
┌─────────────┐       ┌──────────────┐       ┌──────────────┐
│  WhatsApp   │◄─────►│   n8n flow   │◄─────►│ Google Gemini│
│ Business API│       │  (chatbot)   │       │   (LLM API)  │
└─────────────┘       └──────┬───────┘       └──────────────┘
                             │
                             ▼
                      ┌──────────────┐       ┌──────────────┐
                      │  PostgreSQL  │◄─────►│   Dashboard  │
                      │  (compartida)│       │  (Next.js)   │
                      └──────────────┘       └──────────────┘
                                                     ▲
                                                     │
                                              ┌──────┴──────┐
                                              │   Admin /   │
                                              │   Agente    │
                                              └─────────────┘
```

## 🛠️ Stack tecnológico

| Capa | Tecnología | Justificación |
|------|------------|---------------|
| Frontend | Next.js 14 (App Router) + TypeScript | SSR, rutas anidadas, type-safety |
| Estilos | Tailwind CSS | Productividad y consistencia visual |
| Componentes UI | Componentes propios + Radix primitives | Accesibilidad y control total |
| Gráficas | Recharts | Open-source, declarativo, integra con React |
| Autenticación | NextAuth.js (Auth.js) | Estándar de la industria, soporte multi-proveedor |
| Backend | Next.js API Routes | Mismo stack, despliegue unificado |
| Base de datos | PostgreSQL 15+ | Relacional, robusto, ideal para reportes |
| ORM / Cliente DB | `pg` (node-postgres) | Control directo sobre las consultas SQL |
| Hash de contraseñas | bcrypt | Estándar |
| Despliegue | Vercel + Railway | Free tier suficiente para tesis |

## 📦 Estructura del proyecto

```
simec-dashboard/
├── database/
│   ├── schema.sql           # Definición de tablas, índices y vistas
│   └── seed.sql             # Datos iniciales (usuario admin, settings)
├── docs/
│   ├── arquitectura.md      # Documento técnico de arquitectura
│   └── n8n-integration.md   # Cómo conectar el flujo n8n con esta BD
├── src/
│   ├── app/
│   │   ├── login/           # Pantalla de inicio de sesión
│   │   ├── dashboard/       # Área protegida del sistema
│   │   │   ├── page.tsx              # KPIs principales
│   │   │   ├── conversations/        # Bandeja de conversaciones
│   │   │   ├── leads/                # Prospectos calificados
│   │   │   ├── knowledge/            # Base de conocimiento
│   │   │   └── settings/             # Configuración del bot
│   │   └── api/             # Endpoints REST
│   ├── components/          # Componentes React reutilizables
│   ├── lib/                 # Utilidades (db, auth)
│   └── types/               # Tipos TypeScript compartidos
├── .env.example             # Variables de entorno requeridas
└── package.json
```

## ⚙️ Requisitos previos

- Node.js 18.17 o superior
- PostgreSQL 14 o superior
- Una instancia de n8n (auto-hospedada o cloud)
- Cuenta de WhatsApp Business API (Meta)
- API Key de Google Gemini

## 🚀 Instalación

### 1. Clonar y preparar dependencias

```bash
git clone <tu-repo> simec-dashboard
cd simec-dashboard
npm install
```

### 2. Configurar variables de entorno

```bash
cp .env.example .env.local
```

Edita `.env.local` con tus valores:

```
DATABASE_URL=postgresql://usuario:password@localhost:5432/simec
NEXTAUTH_SECRET=<genera-uno-con-openssl-rand-base64-32>
NEXTAUTH_URL=http://localhost:3000
```

### 3. Crear base de datos

```bash
# Crear la base de datos
createdb simec

# Ejecutar el esquema
psql simec < database/schema.sql

# Cargar configuración inicial del bot
psql simec < database/seed.sql

# Crear el usuario administrador (genera hash bcrypt)
npm run create-admin
```

### 4. Levantar el dashboard

```bash
npm run dev
```

Abre [http://localhost:3000](http://localhost:3000) en tu navegador.

**Credenciales por defecto** (si no personalizaste el script):
- Email: `admin@simec.mx`
- Contraseña: `cambiar123` (cámbiala inmediatamente desde Configuración)

### 5. Conectar n8n

Sigue las instrucciones en [`docs/n8n-integration.md`](docs/n8n-integration.md) para modificar tu flujo y que escriba en la misma BD.

## 📊 Módulos implementados

| Módulo | Estado | Descripción |
|--------|--------|-------------|
| Autenticación | 🟢 MVP | Login con email/password y sesiones JWT |
| Dashboard de KPIs | 🟢 MVP | Métricas principales y gráficas |
| Conversaciones | 🟡 En curso | Bandeja, filtros, vista de chat |
| Leads | ⚪ Por hacer | Tabla de prospectos, exportación CSV |
| Base de conocimiento | ⚪ Por hacer | CRUD de FAQs y catálogo |
| Configuración | ⚪ Por hacer | Editor de prompt, horarios |
| Bitácora | ⚪ Por hacer | Audit log de acciones administrativas |

## 🧪 Pruebas

```bash
npm run test          # Pruebas unitarias (Vitest)
npm run test:e2e      # Pruebas end-to-end (Playwright)
```

## 📚 Documentación adicional

- 🪟 [Guía de instalación en Windows 11](WINDOWS_SETUP.md) — comandos de PowerShell adaptados
- 🚀 [Inicio rápido (5 minutos)](QUICKSTART.md) — para macOS / Linux
- [Arquitectura del sistema](docs/arquitectura.md)
- [Integración con n8n](docs/n8n-integration.md)

## 👤 Autor

Desarrollado por **[Tu nombre]** como Trabajo Recepcional bajo modalidad de Trabajo Práctico Técnico.

Director: **[Nombre del director de tesis]**
Universidad Veracruzana — FIEC, Poza Rica – Tuxpan, 2026.

## 📄 Licencia

MIT
