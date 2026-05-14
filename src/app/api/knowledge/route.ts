import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { z } from "zod";
import { authOptions } from "@/lib/auth";
import { query } from "@/lib/db";

const createSchema = z.object({
  title:     z.string().min(2).max(255),
  category:  z.string().min(1).max(50),
  content:   z.string().min(1),
  keywords:  z.array(z.string()).default([]),
  is_active: z.boolean().default(true),
});

/**
 * POST /api/knowledge
 *
 * Crea una nueva entrada en la base de conocimiento.
 * Solo admin y agent pueden crear; viewer solo lectura.
 */
export async function POST(req: NextRequest) {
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
    payload = createSchema.parse(await req.json());
  } catch (err) {
    return NextResponse.json(
      { error: "Invalid payload", details: err instanceof Error ? err.message : err },
      { status: 400 }
    );
  }

  const userId = (session.user as { id?: string }).id;

  try {
    const { rows } = await query<{ id: string }>(
      `INSERT INTO knowledge_base
          (title, category, content, keywords, is_active, created_by, updated_by)
        VALUES ($1, $2, $3, $4, $5, $6::uuid, $6::uuid)
        RETURNING id`,
      [
        payload.title,
        payload.category,
        payload.content,
        payload.keywords,
        payload.is_active,
        userId,
      ]
    );

    await query(
      `INSERT INTO audit_log (user_id, action, entity_type, entity_id, details)
        VALUES ($1::uuid, 'create_knowledge', 'knowledge_base', $2, $3::jsonb)`,
      [
        userId,
        rows[0].id,
        JSON.stringify({ title: payload.title, category: payload.category }),
      ]
    );

    return NextResponse.json({ ok: true, id: rows[0].id });
  } catch (error) {
    console.error("[api] Error creating knowledge entry:", error);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}
