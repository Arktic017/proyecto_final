import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { z } from "zod";
import { authOptions } from "@/lib/auth";
import { query } from "@/lib/db";

const schema = z.object({
  content: z.string().min(1).max(4096),
});

export async function POST(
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
    payload = schema.parse(await req.json());
  } catch (err) {
    return NextResponse.json(
      { error: "Invalid payload", details: err instanceof Error ? err.message : err },
      { status: 400 }
    );
  }

  const userId = (session.user as { id?: string }).id;
  const userName = session.user?.name ?? "Agente";

  try {
    const convResult = await query<{ id: string }>(
      "SELECT id FROM conversations WHERE id = $1",
      [params.id]
    );
    if (convResult.rows.length === 0) {
      return NextResponse.json({ error: "Conversation not found" }, { status: 404 });
    }

    const { rows } = await query<{ id: string; created_at: string }>(
      `INSERT INTO messages (
          conversation_id, direction, sender_role, content, metadata
        )
        VALUES ($1, 'outbound', 'agent', $2, $3)
        RETURNING id, created_at`,
      [
        params.id,
        payload.content,
        JSON.stringify({ agent_id: userId, agent_name: userName }),
      ]
    );

    await query(
      `INSERT INTO audit_log (user_id, action, entity_type, entity_id, details)
        VALUES ($1, 'send_message', 'conversation', $2, $3)`,
      [userId, params.id, JSON.stringify({ message_id: rows[0].id })]
    );

    return NextResponse.json({ ok: true, ...rows[0] });
  } catch (error) {
    console.error("[api] Error sending agent message:", error);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}