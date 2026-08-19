import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { query } from "@/lib/db";

export async function GET(
  _req: NextRequest,
  { params }: { params: { id: string } }
) {
  const session = await getServerSession(authOptions);
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const { rows } = await query(
      `SELECT id, direction, sender_role, content,
              tokens_in, tokens_out, latency_ms, cost_usd,
              intent, created_at
         FROM messages
        WHERE conversation_id = $1
        ORDER BY created_at ASC`,
      [params.id]
    );

    return NextResponse.json({ messages: rows });
  } catch (error) {
    console.error("[api] Error fetching messages:", error);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}