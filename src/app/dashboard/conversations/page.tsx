import Link from "next/link";
import { format } from "date-fns";
import { es } from "date-fns/locale";
import { MessageSquare, ChevronRight, UserCog } from "lucide-react";
import { query } from "@/lib/db";

export const dynamic = "force-dynamic";

interface ConversationRow {
  id:                   string;
  phone_number:         string;
  contact_name:         string | null;
  status:               string;
  human_takeover:       boolean;
  last_message_at:      string;
  message_count:        number;
  last_message_preview: string | null;
}

async function getConversations() {
  const { rows } = await query<ConversationRow>(`
    SELECT
      c.id,
      c.phone_number,
      c.contact_name,
      c.status,
      c.human_takeover,
      c.last_message_at,
      (SELECT COUNT(*) FROM messages m WHERE m.conversation_id = c.id) AS message_count,
      (SELECT content FROM messages m
        WHERE m.conversation_id = c.id
        ORDER BY m.created_at DESC LIMIT 1) AS last_message_preview
    FROM conversations c
    ORDER BY c.last_message_at DESC
    LIMIT 50
  `);
  return rows;
}

export default async function ConversationsPage() {
  const conversations = await getConversations();

  return (
    <div className="p-8 max-w-7xl mx-auto">
      <header className="mb-6">
        <h1 className="text-2xl font-semibold text-slate-900">Conversaciones</h1>
        <p className="text-sm text-slate-500 mt-1">
          {conversations.length === 0
            ? "Aún no hay conversaciones registradas."
            : `${conversations.length} conversaciones recientes. Haz clic en cualquiera para ver el detalle.`}
        </p>
      </header>

      {conversations.length === 0 ? (
        <div className="bg-white border border-slate-200 rounded-xl p-12 text-center">
          <MessageSquare className="w-10 h-10 text-slate-300 mx-auto mb-3" />
          <p className="text-sm text-slate-500">
            Cuando el bot reciba mensajes en WhatsApp, aparecerán aquí.
          </p>
        </div>
      ) : (
        <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
          <table className="w-full text-sm">
            <thead className="bg-slate-50 border-b border-slate-200">
              <tr>
                <th className="text-left font-medium text-slate-600 px-5 py-3">Contacto</th>
                <th className="text-left font-medium text-slate-600 px-5 py-3">Último mensaje</th>
                <th className="text-left font-medium text-slate-600 px-5 py-3">Modo</th>
                <th className="text-right font-medium text-slate-600 px-5 py-3">Mensajes</th>
                <th className="text-right font-medium text-slate-600 px-5 py-3">Actualizado</th>
                <th className="w-10"></th>
              </tr>
            </thead>
            <tbody>
              {conversations.map((c) => (
                <tr
                  key={c.id}
                  className="border-b border-slate-100 hover:bg-brand-50/50 transition group"
                >
                  <td className="px-5 py-3">
                    <Link href={`/dashboard/conversations/${c.id}`} className="block">
                      <div className="font-medium text-slate-900 group-hover:text-brand-700">
                        {c.contact_name ?? "Sin nombre"}
                      </div>
                      <div className="text-xs text-slate-500 font-mono">{c.phone_number}</div>
                    </Link>
                  </td>
                  <td className="px-5 py-3 text-slate-600 max-w-xs truncate">
                    <Link href={`/dashboard/conversations/${c.id}`} className="block truncate">
                      {c.last_message_preview ?? "—"}
                    </Link>
                  </td>
                  <td className="px-5 py-3">
                    <Link href={`/dashboard/conversations/${c.id}`} className="block">
                      {c.human_takeover ? (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-medium bg-amber-100 text-amber-800">
                          <UserCog className="w-3 h-3" />
                          Humano
                        </span>
                      ) : (
                        <span className="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium bg-emerald-50 text-emerald-700">
                          Bot
                        </span>
                      )}
                    </Link>
                  </td>
                  <td className="px-5 py-3 text-right tabular-nums text-slate-600">
                    <Link href={`/dashboard/conversations/${c.id}`} className="block">
                      {c.message_count}
                    </Link>
                  </td>
                  <td className="px-5 py-3 text-right text-xs text-slate-500">
                    <Link href={`/dashboard/conversations/${c.id}`} className="block">
                      {format(new Date(c.last_message_at), "d MMM, HH:mm", { locale: es })}
                    </Link>
                  </td>
                  <td className="px-2 py-3 text-slate-300 group-hover:text-brand-600">
                    <Link href={`/dashboard/conversations/${c.id}`}>
                      <ChevronRight className="w-4 h-4" />
                    </Link>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}