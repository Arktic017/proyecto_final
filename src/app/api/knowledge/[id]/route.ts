import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { z } from "zod";
import { authOptions } from "@/lib/auth";
import { query } from "@/lib/db";

const updateSchema = z.object({
  title:     z.string().min(2).max(255),
  category:  z.string().min(1).max(50),
  content:   z.string().min(1),
  keywords:  z.array(z.string()).default([]),
  is_active: z.boolean(),
});

/**
 * PUT /api/knowledge/[id]
 * Actualiza una entrada existente.
 */
export async function PUT(
  req: NextRequest,
  { params }: { params: { id: string } }
) {
  const session = await getServerSession(authOptions);
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const role = (session.user as { role?: string }).role;
  if (role !== "admin" && role !== "agent") {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  let payload;
  try {
    payload = updateSchema.parse(await req.json());
  } catch (err) {
    return NextResponse.json(
      { error: "Invalid payload", details: err instanceof Error ? err.message : err },
      { status: 400 }
    );
  }

  const userId = (session.user as { id?: string }).id;

  try {
    const { rows } = await query<{ id: string }>(
      `UPDATE knowledge_base
          SET title      = $1,
              category   = $2,
              content    = $3,
              keywords   = $4,
              is_active  = $5,
              updated_by = $6::uuid
        WHERE id = $7::uuid
        RETURNING id`,
      [
        payload.title,
        payload.category,
        payload.content,
        payload.keywords,
        payload.is_active,
        userId,
        params.id,
      ]
    );

    if (rows.length === 0) {
      return NextResponse.json({ error: "Not found" }, { status: 404 });
    }

    await query(
      `INSERT INTO audit_log (user_id, action, entity_type, entity_id, details)
        VALUES ($1::uuid, 'update_knowledge', 'knowledge_base', $2, $3::jsonb)`,
      [
        userId,
        params.id,
        JSON.stringify({ title: payload.title, category: payload.category }),
      ]
    );

    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error("[api] Error updating knowledge entry:", error);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}

/**
 * DELETE /api/knowledge/[id]
 * Borra una entrada. Solo admin.
 */
export async function DELETE(
  _req: NextRequest,
  { params }: { params: { id: string } }
) {
  const session = await getServerSession(authOptions);
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const role = (session.user as { role?: string }).role;
  if (role !== "admin") {
    return NextResponse.json(
      { error: "Solo administradores pueden eliminar entradas" },
      { status: 403 }
    );
  }

  const userId = (session.user as { id?: string }).id;

  try {
    const { rows } = await query<{ id: string; title: string }>(
      `DELETE FROM knowledge_base
        WHERE id = $1::uuid
        RETURNING id, title`,
      [params.id]
    );

    if (rows.length === 0) {
      return NextResponse.json({ error: "Not found" }, { status: 404 });
    }

    await query(
      `INSERT INTO audit_log (user_id, action, entity_type, entity_id, details)
        VALUES ($1::uuid, 'delete_knowledge', 'knowledge_base', $2, $3::jsonb)`,
      [userId, params.id, JSON.stringify({ title: rows[0].title })]
    );

    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error("[api] Error deleting knowledge entry:", error);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}
