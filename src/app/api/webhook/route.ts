import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { query } from "@/lib/db";

/**
 * Endpoint que n8n llama después de procesar cada mensaje.
 * Inserta el mensaje en la BD y crea la conversación si no existe.
 *
 * Headers requeridos:
 *   Authorization: Bearer <N8N_WEBHOOK_TOKEN>
 *
 * Body:
 *   {
 *     phone_number: string,
 *     whatsapp_message_id?: string,
 *     direction: "inbound" | "outbound",
 *     sender_role: "user" | "bot" | "agent" | "system",
 *     content: string,
 *     intent?: string,
 *     tokens_in?: number,
 *     tokens_out?: number,
 *     latency_ms?: number,
 *     cost_usd?: number,
 *     metadata?: object
 *   }
 */

const messageSchema = z.object({
  phone_number:        z.string().min(8).max(20),
  whatsapp_message_id: z.string().optional(),
  direction:           z.enum(["inbound", "outbound"]),
  sender_role:         z.enum(["user", "bot", "agent", "system"]),
  content:             z.string().min(1),
  intent:              z.string().optional(),
  tokens_in:           z.number().int().nonnegative().default(0),
  tokens_out:          z.number().int().nonnegative().default(0),
  latency_ms:          z.number().int().nonnegative().default(0),
  cost_usd:            z.number().nonnegative().default(0),
  metadata:            z.record(z.unknown()).default({}),
});

export async function POST(req: NextRequest) {
  // Validar token compartido
  const auth = req.headers.get("authorization");
  const expected = `Bearer ${process.env.N8N_WEBHOOK_TOKEN}`;
  if (!process.env.N8N_WEBHOOK_TOKEN || auth !== expected) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  // Parsear y validar body
  let payload;
  try {
    const json = await req.json();
    payload = messageSchema.parse(json);
  } catch (err) {
    return NextResponse.json(
      { error: "Invalid payload", details: err instanceof Error ? err.message : err },
      { status: 400 }
    );
  }

  try {
    // Deduplicación por whatsapp_message_id
    if (payload.whatsapp_message_id) {
      const { rows } = await query<{ id: string }>(
        "SELECT id FROM messages WHERE whatsapp_message_id = $1 LIMIT 1",
        [payload.whatsapp_message_id]
      );
      if (rows.length > 0) {
        return NextResponse.json({ status: "duplicate", id: rows[0].id });
      }
    }

    // Crear conversación si no existe (UPSERT)
    const conversationResult = await query<{ id: string }>(
      `INSERT INTO conversations (phone_number)
        VALUES ($1)
        ON CONFLICT (phone_number) DO UPDATE SET last_message_at = NOW()
        RETURNING id`,
      [payload.phone_number]
    );
    const conversationId = conversationResult.rows[0].id;

    // Insertar mensaje
    const messageResult = await query<{ id: string }>(
      `INSERT INTO messages (
          conversation_id, whatsapp_message_id, direction, sender_role, content,
          intent, tokens_in, tokens_out, latency_ms, cost_usd, metadata
        )
        VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11)
        RETURNING id`,
      [
        conversationId,
        payload.whatsapp_message_id ?? null,
        payload.direction,
        payload.sender_role,
        payload.content,
        payload.intent ?? null,
        payload.tokens_in,
        payload.tokens_out,
        payload.latency_ms,
        payload.cost_usd,
        JSON.stringify(payload.metadata),
      ]
    );

    return NextResponse.json({
      status: "ok",
      message_id:      messageResult.rows[0].id,
      conversation_id: conversationId,
    });
  } catch (error) {
    console.error("[webhook] Error procesando mensaje:", error);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}
