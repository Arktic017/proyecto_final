import { notFound } from "next/navigation";
import Link from "next/link";
import { getServerSession } from "next-auth";
import { ArrowLeft } from "lucide-react";
import { authOptions } from "@/lib/auth";
import { query } from "@/lib/db";
import { ChatView } from "@/components/chat/ChatView";
import type { MessageData } from "@/components/chat/MessageBubble";

export const dynamic = "force-dynamic";

interface ConversationDetail {
  id:             string;
  phone_number:   string;
  contact_name:   string | null;
  human_takeover: boolean;
  total_messages: number;
  total_tokens:   number;
  total_cost:     number;
  avg_latency_ms: number;
}

async function getData(id: string) {
  const convResult = await query<ConversationDetail>(
    `SELECT
        c.id,
        c.phone_number,
        c.contact_name,
        c.human_takeover,
        (SELECT COUNT(*) FROM messages m WHERE m.conversation_id = c.id)::INTEGER AS total_messages,
        (SELECT COALESCE(SUM(tokens_in + tokens_out), 0)::INTEGER
           FROM messages m WHERE m.conversation_id = c.id) AS total_tokens,
        (SELECT COALESCE(SUM(cost_usd), 0)::NUMERIC
           FROM messages m WHERE m.conversation_id = c.id) AS total_cost,
        (SELECT COALESCE(AVG(latency_ms), 0)::INTEGER
           FROM messages m
           WHERE m.conversation_id = c.id AND m.sender_role = 'bot') AS avg_latency_ms
      FROM conversations c
      WHERE c.id = $1`,
    [id]
  );

  if (convResult.rows.length === 0) return null;

  const messagesResult = await query<MessageData>(
    `SELECT id, direction, sender_role, content,
            tokens_in, tokens_out, latency_ms, cost_usd, intent, created_at
       FROM messages
      WHERE conversation_id = $1
      ORDER BY created_at ASC`,
    [id]
  );

  return {
    conversation: convResult.rows[0],
    messages: messagesResult.rows,
  };
}

export default async function ConversationDetailPage({
  params,
}: {
  params: { id: string };
}) {
  const session = await getServerSession(authOptions);
  const role = (session?.user as { role?: string })?.role ?? "viewer";
  const canModerate = role === "admin" || role === "agent";

  const data = await getData(params.id);
  if (!data) notFound();

  const { conversation, messages } = data;

  return (
    <div className="flex flex-col h-full">
      <div className="bg-white border-b border-slate-200 px-5 py-2 shrink-0">
        <Link
          href="/dashboard/conversations"
          className="inline-flex items-center gap-1.5 text-sm text-slate-500 hover:text-brand-700 transition"
        >
          <ArrowLeft className="w-4 h-4" />
          Volver a conversaciones
        </Link>
      </div>

      <div className="flex-1 min-h-0">
        <ChatView
          conversationId={conversation.id}
          phoneNumber={conversation.phone_number}
          contactName={conversation.contact_name}
          initialMessages={messages}
          humanTakeover={conversation.human_takeover}
          totalMessages={Number(conversation.total_messages)}
          totalTokens={Number(conversation.total_tokens)}
          totalCost={Number(conversation.total_cost)}
          avgLatencyMs={Number(conversation.avg_latency_ms)}
          canModerate={canModerate}
        />
      </div>
    </div>
  );
}