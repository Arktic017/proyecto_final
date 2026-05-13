import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { z } from "zod";
import { authOptions } from "@/lib/auth";
import { query } from "@/lib/db";

/**
 * PUT /api/settings/[key]
 *
 * Actualiza el valor de un setting. Solo admin puede ejecutarlo.
 * Registra el cambio en audit_log con el valor anterior y nuevo.
 */

const schema = z.object({
  value: z.unknown(), // se guarda como JSONB, cualquier tipo válido de JSON
});

export async function PUT(
  req: NextRequest,
  { params }: { params: { key: string } }
) {
  const session = await getServerSession(authOptions);
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const role = (session.user as { role?: string }).role;
  if (role !== "admin") {
    return NextResponse.json(
      { error: "Solo administradores pueden modificar la configuración" },
      { status: 403 }
    );
  }

  let payload;
  try {
    payload = schema.parse(await req.json());
  } catch (err) {
    return NextResponse.json(
      { error: "Invalid payload", details: err instanceof Error ? err.message : err },
      { status: 400 }
    );
  }

  const userId = (session.user as { id?: string }).id;

  try {
    // Obtener valor anterior para auditoría
    const prevResult = await query<{ value: unknown }>(
      "SELECT value FROM settings WHERE key = $1",
      [params.key]
    );

    if (prevResult.rows.length === 0) {
      return NextResponse.json(
        { error: `Setting "${params.key}" no existe` },
        { status: 404 }
      );
    }

    const previousValue = prevResult.rows[0].value;

    // Actualizar
    const { rows } = await query<{ key: string; value: unknown; updated_at: string }>(
      `UPDATE settings
          SET value      = $1::jsonb,
              updated_by = $2::uuid,
              updated_at = NOW()
        WHERE key = $3
        RETURNING key, value, updated_at`,
      [JSON.stringify(payload.value), userId, params.key]
    );

    // Auditoría
    await query(
      `INSERT INTO audit_log (user_id, action, entity_type, entity_id, details)
        VALUES ($1::uuid, 'update_setting', 'setting', $2, $3::jsonb)`,
      [
        userId,
        params.key,
        JSON.stringify({
          previous_value: previousValue,
          new_value:      payload.value,
        }),
      ]
    );

    return NextResponse.json({ ok: true, ...rows[0] });
  } catch (error) {
    console.error("[api] Error updating setting:", error);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}
