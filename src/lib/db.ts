import { Pool, QueryResult, QueryResultRow } from "pg";

/**
 * Cliente singleton de PostgreSQL.
 * Reutiliza la misma pool de conexiones entre llamadas (importante en serverless).
 */
declare global {
  // eslint-disable-next-line no-var
  var pgPool: Pool | undefined;
}

const pool =
  global.pgPool ??
  new Pool({
    connectionString: process.env.DATABASE_URL,
    max: 10,
    idleTimeoutMillis: 30_000,
    connectionTimeoutMillis: 5_000,
  });

if (process.env.NODE_ENV !== "production") {
  global.pgPool = pool;
}

/**
 * Helper tipado para ejecutar consultas.
 *
 * @example
 *   const { rows } = await query<User>("SELECT * FROM users WHERE id = $1", [id]);
 */
export async function query<T extends QueryResultRow = QueryResultRow>(
  text: string,
  params?: unknown[]
): Promise<QueryResult<T>> {
  const start = Date.now();
  try {
    const result = await pool.query<T>(text, params as never);
    const duration = Date.now() - start;
    if (process.env.NODE_ENV === "development" && duration > 100) {
      console.warn(`[db] Query lenta (${duration}ms):`, text.slice(0, 80));
    }
    return result;
  } catch (error) {
    console.error("[db] Error en query:", text.slice(0, 80), error);
    throw error;
  }
}

export { pool };
