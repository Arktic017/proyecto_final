#!/usr/bin/env node
/**
 * Crea el usuario administrador inicial del dashboard.
 *
 * Uso:
 *   node scripts/create-admin.js [email] [password]
 *
 * Ejemplo:
 *   node scripts/create-admin.js admin@simec.mx miPasswordSegura123
 *
 * Si no se proveen argumentos usa los valores por defecto.
 */

const bcrypt = require("bcryptjs");
const { Client } = require("pg");
require("dotenv").config({ path: ".env.local" });

const DEFAULT_EMAIL    = "admin@simec.mx";
const DEFAULT_PASSWORD = "cambiar123";
const DEFAULT_NAME     = "Administrador SIMEC";

async function main() {
  const email    = process.argv[2] || DEFAULT_EMAIL;
  const password = process.argv[3] || DEFAULT_PASSWORD;

  if (!process.env.DATABASE_URL) {
    console.error("❌ DATABASE_URL no está configurado. Crea .env.local primero.");
    process.exit(1);
  }

  const client = new Client({ connectionString: process.env.DATABASE_URL });
  await client.connect();

  try {
    const passwordHash = await bcrypt.hash(password, 10);

    const result = await client.query(
      `INSERT INTO users (email, password_hash, full_name, role)
        VALUES ($1, $2, $3, 'admin')
        ON CONFLICT (email)
        DO UPDATE SET password_hash = EXCLUDED.password_hash
        RETURNING id, email, role`,
      [email.toLowerCase().trim(), passwordHash, DEFAULT_NAME]
    );

    const user = result.rows[0];
    console.log("✅ Usuario administrador creado / actualizado:");
    console.log(`   Email: ${user.email}`);
    console.log(`   Rol:   ${user.role}`);
    console.log(`   ID:    ${user.id}`);
    console.log("");
    if (password === DEFAULT_PASSWORD) {
      console.log("⚠️  Estás usando la contraseña por defecto. Cámbiala desde el dashboard.");
    }
  } catch (error) {
    console.error("❌ Error creando usuario:", error.message);
    process.exit(1);
  } finally {
    await client.end();
  }
}

main();
