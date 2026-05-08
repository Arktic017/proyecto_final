# 🚀 Empezar en 5 minutos

> **¿Estás en Windows?** Lee [`WINDOWS_SETUP.md`](WINDOWS_SETUP.md), tiene los comandos adaptados a PowerShell.

Esta guía es para que tengas el dashboard corriendo localmente lo más rápido posible. Lee `README.md` para detalles completos.

## Requisitos

- Node.js 18+ ([descargar](https://nodejs.org/))
- PostgreSQL 14+ ([descargar](https://www.postgresql.org/download/) o usa Docker)
- Editor de código (VS Code recomendado)

## Pasos

### 1. Instalar dependencias

```bash
cd simec-dashboard
npm install
```

Esto descargará Next.js, React, Tailwind, NextAuth, pg, recharts, etc. Toma 1-2 minutos.

### 2. Levantar PostgreSQL (opción Docker, la más fácil)

```bash
docker run --name simec-postgres \
  -e POSTGRES_PASSWORD=postgres \
  -e POSTGRES_DB=simec \
  -p 5432:5432 \
  -d postgres:15
```

O si ya tienes PostgreSQL instalado:

```bash
createdb simec
```

### 3. Crear las tablas y configuración

```bash
psql postgresql://postgres:postgres@localhost:5432/simec < database/schema.sql
psql postgresql://postgres:postgres@localhost:5432/simec < database/seed.sql

# Opcional: cargar datos de ejemplo para ver el dashboard con métricas
psql postgresql://postgres:postgres@localhost:5432/simec < database/sample-data.sql
```

### 4. Configurar variables de entorno

```bash
cp .env.example .env.local
```

Edita `.env.local` y reemplaza al menos:

```
DATABASE_URL=postgresql://postgres:postgres@localhost:5432/simec
NEXTAUTH_SECRET=cualquier_string_largo_aleatorio_aqui
```

Para generar un secret bueno:

```bash
openssl rand -base64 32
```

### 5. Crear el usuario administrador

```bash
npm run create-admin
```

Esto crea el usuario `admin@simec.mx` con contraseña `cambiar123`.

Para usar tus propios valores:

```bash
npm run create-admin tu@correo.com tuPasswordSegura
```

### 6. Levantar el dashboard

```bash
npm run dev
```

Abre [http://localhost:3000](http://localhost:3000)

### 7. Iniciar sesión

- **Email**: `admin@simec.mx`
- **Contraseña**: `cambiar123`

## ¿Qué deberías ver?

- **/login** → Pantalla de login con el logo SIMEC
- **/dashboard** → KPIs (con números si cargaste sample-data) + gráfica de mensajes
- **/dashboard/conversations** → Tabla de conversaciones recientes
- **/dashboard/settings** → Configuración del bot en JSON

## Próximos pasos

1. Lee `docs/arquitectura.md` para entender el diseño completo.
2. Lee `docs/n8n-integration.md` para conectar tu flujo n8n.
3. Implementa los módulos faltantes (Leads, Conocimiento, edición de Settings).
4. Documenta cada decisión técnica para tu trabajo recepcional.

## Problemas comunes

**"Cannot connect to database"**
→ Verifica que PostgreSQL esté corriendo y que `DATABASE_URL` apunte a la BD correcta.

**"NextAuth secret is missing"**
→ Asegúrate de tener `NEXTAUTH_SECRET` en `.env.local` y reinicia `npm run dev`.

**"bcrypt installation failed"**
→ En Windows puede requerir build tools. Instala con: `npm install --build-from-source bcrypt`

**Hash de contraseña no coincide**
→ Si modificaste el seed, regenera el hash con:
```bash
node -e "console.log(require('bcrypt').hashSync('tu_password', 10))"
```
