import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { z } from "zod";
import { authOptions } from "@/lib/auth";
import { query } from "@/lib/db";

const schema = z.object({
  human_takeover: z.boolean(),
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

  try {
    const { rows } = await query<{ id: string; human_takeover: boolean }>(
      `UPDATE conversations
          SET human_takeover    = $1,
              assigned_user_id  = CASE WHEN $1 THEN $2::uuid ELSE NULL END
        WHERE id = $3::uuid
        RETURNING id, human_takeover`,
      [payload.human_takeover, userId, params.id]
    );

    if (rows.length === 0) {
      return NextResponse.json({ error: "Not found" }, { status: 404 });
    }

    await query(
      `INSERT INTO audit_log (user_id, action, entity_type, entity_id, details)
        VALUES ($1, $2, 'conversation', $3, $4)`,
      [
        userId,
        payload.human_takeover ? "takeover_on" : "takeover_off",
        params.id,
        JSON.stringify({ human_takeover: payload.human_takeover }),
      ]
    );

    return NextResponse.json({ ok: true, ...rows[0] });
  } catch (error) {
    console.error("[api] Error toggling takeover:", error);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}