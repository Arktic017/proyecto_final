# 🪟 Guía de instalación en Windows 11

Esta guía está adaptada para desarrolladores en Windows 11. Cubre todas las particularidades del entorno (PowerShell, paths, bcrypt, PostgreSQL, etc.).

## Requisitos previos

### 1. Node.js 18 o superior

Descarga el instalador LTS desde [nodejs.org](https://nodejs.org/) y ejecútalo. Acepta los valores por defecto del instalador.

Verifica:

```powershell
node --version    # debe ser v18.17.0 o superior
npm --version
```

### 2. Git

Descarga desde [git-scm.com](https://git-scm.com/download/win). Durante la instalación elige "Git from the command line and also from 3rd-party software".

### 3. PostgreSQL — elige UNA opción

#### Opción A: Docker Desktop (RECOMENDADO, más limpio)

1. Instala [Docker Desktop](https://www.docker.com/products/docker-desktop/) para Windows.
2. Reinicia tu PC cuando lo pida.
3. Abre Docker Desktop y espera a que diga "Engine running".

#### Opción B: PostgreSQL nativo

1. Descarga el instalador desde [postgresql.org/download/windows](https://www.postgresql.org/download/windows/) (EnterpriseDB).
2. Durante la instalación:
   - Anota la **contraseña** del usuario `postgres` (la necesitarás).
   - Deja el puerto en `5432`.
   - Acepta instalar pgAdmin 4 (UI gráfica útil).
3. Agrega `psql` al PATH: la ruta típica es `C:\Program Files\PostgreSQL\16\bin`.

### 4. Editor de código

[VS Code](https://code.visualstudio.com/) con estas extensiones recomendadas:
- ESLint
- Tailwind CSS IntelliSense
- PostgreSQL (cweijan.vscode-postgresql-client2)
- Prettier

## Instalación del proyecto

Abre **PowerShell** (no CMD) en la carpeta donde quieras el proyecto.

### Paso 1: Descomprimir y entrar

```powershell
# Descomprime el ZIP donde gustes, por ejemplo en Documentos
cd $HOME\Documents\simec-dashboard
```

### Paso 2: Instalar dependencias

```powershell
npm install
```

> **Nota**: Este proyecto usa `bcryptjs` (JavaScript puro) en lugar de `bcrypt` (C++ nativo) precisamente para evitar problemas de compilación en Windows. La instalación debería ser limpia y sin warnings de node-gyp.

### Paso 3: Levantar PostgreSQL

#### Si elegiste Docker:

```powershell
docker run --name simec-postgres `
  -e POSTGRES_PASSWORD=postgres `
  -e POSTGRES_DB=simec `
  -p 5432:5432 `
  -d postgres:15
```

> Nota el uso de **acento grave** (`` ` ``) como continuación de línea en PowerShell, en lugar del `\` de bash.

Verifica que está corriendo:

```powershell
docker ps
```

Para detenerlo después: `docker stop simec-postgres`
Para reanudarlo: `docker start simec-postgres`

#### Si elegiste PostgreSQL nativo:

Abre **SQL Shell (psql)** desde el menú de inicio. Te pedirá:
- Server: `localhost` (Enter)
- Database: `postgres` (Enter)
- Port: `5432` (Enter)
- Username: `postgres` (Enter)
- Password: la que pusiste al instalar

Luego en el prompt de `psql`:

```sql
CREATE DATABASE simec;
\q
```

### Paso 4: Ejecutar los scripts SQL

Desde PowerShell, en la carpeta del proyecto:

#### Si usas Docker:

```powershell
# Schema
Get-Content database\schema.sql | docker exec -i simec-postgres psql -U postgres -d simec

# Configuración inicial
Get-Content database\seed.sql | docker exec -i simec-postgres psql -U postgres -d simec

# (Opcional) datos de ejemplo
Get-Content database\sample-data.sql | docker exec -i simec-postgres psql -U postgres -d simec
```

#### Si usas PostgreSQL nativo:

```powershell
psql -U postgres -d simec -f database\schema.sql
psql -U postgres -d simec -f database\seed.sql
psql -U postgres -d simec -f database\sample-data.sql
```

Te pedirá la contraseña del usuario `postgres` cada vez. Para evitarlo, define la variable:

```powershell
$env:PGPASSWORD = "tu_password"
```

### Paso 5: Configurar variables de entorno

```powershell
Copy-Item .env.example .env.local
notepad .env.local
```

Edita el archivo. Si usas Docker con los valores del ejemplo:

```
DATABASE_URL=postgresql://postgres:postgres@localhost:5432/simec
NEXTAUTH_SECRET=pega_aqui_un_string_largo_aleatorio
NEXTAUTH_URL=http://localhost:3000
N8N_WEBHOOK_TOKEN=otro_string_largo_aleatorio
NODE_ENV=development
```

Para generar un secret bueno en PowerShell:

```powershell
[Convert]::ToBase64String([System.Security.Cryptography.RandomNumberGenerator]::GetBytes(32))
```

Copia el resultado y pégalo en `NEXTAUTH_SECRET`.

### Paso 6: Crear el usuario administrador

```powershell
npm run create-admin
```

Esto crea `admin@simec.mx` con contraseña `cambiar123`. Para personalizar:

```powershell
npm run create-admin tu@correo.com tuPasswordSegura
```

### Paso 7: Levantar el dashboard

```powershell
npm run dev
```

Abre [http://localhost:3000](http://localhost:3000) en tu navegador.

## Problemas comunes en Windows

### "El término 'psql' no se reconoce"

PostgreSQL no está en el PATH. Agrégalo:

1. Win+R → `sysdm.cpl` → pestaña "Opciones avanzadas" → "Variables de entorno".
2. En "Variables del sistema" busca `Path` → Editar → Nuevo.
3. Agrega: `C:\Program Files\PostgreSQL\16\bin` (ajusta la versión).
4. Cierra y reabre PowerShell.

### "EACCES" o errores de permisos

Ejecuta PowerShell **como administrador** una sola vez para hacer `npm install`, luego vuelve a modo normal.

### El puerto 3000 ya está ocupado

```powershell
# Ver qué proceso lo usa
netstat -ano | findstr :3000

# Matarlo (reemplaza PID por el número que devolvió)
taskkill /PID <PID> /F
```

O cambia el puerto: `npm run dev -- -p 3001`

### Docker pide WSL 2

Es lo normal en Windows 11. Sigue las instrucciones del propio Docker Desktop (te lleva a habilitar WSL automáticamente).

### CRLF / LF warnings al hacer git commit

Configura Git una sola vez:

```powershell
git config --global core.autocrlf true
```

## Recomendación para tu workflow diario

1. Una terminal PowerShell con `npm run dev` (Next.js corriendo).
2. Otra terminal con Docker Desktop o `psql` para inspeccionar la BD.
3. VS Code abierto en la raíz del proyecto.
4. Postman o Thunder Client (extensión VS Code) para probar el endpoint `/api/webhook`.

## Si vas a usar n8n localmente también

La opción más limpia en Windows es correr n8n en otro contenedor Docker:

```powershell
docker run --name n8n `
  -p 5678:5678 `
  -v n8n_data:/home/node/.n8n `
  -d n8nio/n8n
```

Abre [http://localhost:5678](http://localhost:5678) y configura tu flujo. Para que n8n alcance la BD del dashboard:

- Si ambos están en Docker: usa `host.docker.internal` como host de PostgreSQL.
- Si PostgreSQL está nativo en Windows: igual usa `host.docker.internal`.

## Siguiente paso

Una vez que tengas todo corriendo, sigue con `docs/n8n-integration.md` para conectar tu flujo de WhatsApp con la base de datos del dashboard.
