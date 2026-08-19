"use client";

import { useState, useEffect, useRef, FormEvent, useCallback } from "react";
import { Send, UserCog, Power, Loader2, RefreshCw } from "lucide-react";
import { cn } from "@/lib/utils";
import { MessageBubble, type MessageData } from "@/components/chat/MessageBubble";

interface ChatViewProps {
  conversationId:    string;
  phoneNumber:       string;
  contactName:       string | null;
  initialMessages:   MessageData[];
  humanTakeover:     boolean;
  totalMessages:     number;
  totalTokens:       number;
  totalCost:         number;
  avgLatencyMs:      number;
  canModerate:       boolean;
}

const POLL_INTERVAL_MS = 5000;

export function ChatView({
  conversationId,
  phoneNumber,
  contactName,
  initialMessages,
  humanTakeover: initialTakeover,
  totalMessages,
  totalTokens,
  totalCost,
  avgLatencyMs,
  canModerate,
}: ChatViewProps) {
  const [messages, setMessages]     = useState<MessageData[]>(initialMessages);
  const [takeover, setTakeover]     = useState(initialTakeover);
  const [draft, setDraft]           = useState("");
  const [sending, setSending]       = useState(false);
  const [toggling, setToggling]     = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const messagesEndRef              = useRef<HTMLDivElement>(null);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages.length]);

  const fetchMessages = useCallback(async () => {
    try {
      const res = await fetch(`/api/conversations/${conversationId}/messages`);
      if (!res.ok) return;
      const data = await res.json();
      setMessages(data.messages ?? []);
    } catch {
      // silencioso
    }
  }, [conversationId]);

  useEffect(() => {
    const id = setInterval(fetchMessages, POLL_INTERVAL_MS);
    return () => clearInterval(id);
  }, [fetchMessages]);

  async function handleManualRefresh() {
    setRefreshing(true);
    await fetchMessages();
    setRefreshing(false);
  }

  async function handleToggleTakeover() {
    setToggling(true);
    try {
      const res = await fetch(`/api/conversations/${conversationId}/takeover`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ human_takeover: !takeover }),
      });
      if (res.ok) {
        setTakeover(!takeover);
      } else {
        alert("No se pudo cambiar el modo de atención");
      }
    } finally {
      setToggling(false);
    }
  }

  async function handleSend(e: FormEvent) {
    e.preventDefault();
    const text = draft.trim();
    if (!text || sending) return;

    setSending(true);
    try {
      const res = await fetch(`/api/conversations/${conversationId}/send`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ content: text }),
      });
      if (res.ok) {
        setDraft("");
        await fetchMessages();
      } else {
        alert("No se pudo enviar el mensaje");
      }
    } finally {
      setSending(false);
    }
  }

  return (
    <div className="flex h-full">
      <div className="flex-1 flex flex-col bg-slate-50 min-w-0">
        <header className="bg-white border-b border-slate-200 px-5 py-3 flex items-center justify-between shrink-0">
          <div>
            <h1 className="font-semibold text-slate-900 text-sm">
              {contactName ?? "Sin nombre"}
            </h1>
            <p className="text-xs text-slate-500 font-mono">{phoneNumber}</p>
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={handleManualRefresh}
              className="p-2 rounded-lg hover:bg-slate-100 transition text-slate-500"
              title="Refrescar mensajes"
            >
              <RefreshCw className={cn("w-4 h-4", refreshing && "animate-spin")} />
            </button>
            {takeover && (
              <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-amber-100 text-amber-800 text-xs font-medium">
                <UserCog className="w-3 h-3" />
                Atención humana
              </span>
            )}
          </div>
        </header>

        <div className="flex-1 overflow-y-auto px-5 py-5">
          {messages.length === 0 ? (
            <div className="text-center text-sm text-slate-400 mt-10">
              No hay mensajes en esta conversación
            </div>
          ) : (
            messages.map((m) => <MessageBubble key={m.id} message={m} />)
          )}
          <div ref={messagesEndRef} />
        </div>

        {canModerate && takeover && (
          <form
            onSubmit={handleSend}
            className="bg-white border-t border-slate-200 px-5 py-3 flex gap-2 shrink-0"
          >
            <input
              type="text"
              value={draft}
              onChange={(e) => setDraft(e.target.value)}
              placeholder="Escribe una respuesta como agente humano..."
              className="flex-1 px-3.5 py-2 text-sm rounded-lg border border-slate-300 focus:border-brand-500 focus:ring-2 focus:ring-brand-100 outline-none transition"
              disabled={sending}
            />
            <button
              type="submit"
              disabled={sending || !draft.trim()}
              className="px-4 py-2 bg-brand-600 hover:bg-brand-700 disabled:bg-slate-300 text-white text-sm font-medium rounded-lg transition flex items-center gap-2"
            >
              {sending ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <Send className="w-4 h-4" />
              )}
              Enviar
            </button>
          </form>
        )}
        {canModerate && !takeover && (
          <div className="bg-white border-t border-slate-200 px-5 py-3 text-center shrink-0">
            <p className="text-xs text-slate-500">
              El bot está respondiendo automáticamente. Activa{" "}
              <strong>Atención humana</strong> para responder tú.
            </p>
          </div>
        )}
      </div>

      <aside className="w-72 shrink-0 bg-white border-l border-slate-200 overflow-y-auto">
        <div className="p-5 space-y-5">
          {canModerate && (
            <section>
              <h3 className="text-xs font-semibold text-slate-500 uppercase tracking-wide mb-2">
                Modo de atención
              </h3>
              <button
                onClick={handleToggleTakeover}
                disabled={toggling}
                className={cn(
                  "w-full flex items-center justify-center gap-2 px-3 py-2.5 rounded-lg text-sm font-medium transition",
                  takeover
                    ? "bg-amber-100 hover:bg-amber-200 text-amber-900 border border-amber-300"
                    : "bg-slate-100 hover:bg-slate-200 text-slate-700 border border-slate-300"
                )}
              >
                {toggling ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <Power className="w-4 h-4" />
                )}
                {takeover ? "Devolver al bot" : "Tomar control humano"}
              </button>
              <p className="text-[11px] text-slate-500 mt-2 leading-snug">
                {takeover
                  ? "El bot está pausado para esta conversación. Tus mensajes se envían como agente humano."
                  : "Activa esto si necesitas responder personalmente. El bot dejará de responder automáticamente."}
              </p>
            </section>
          )}

          <section>
            <h3 className="text-xs font-semibold text-slate-500 uppercase tracking-wide mb-2">
              Métricas
            </h3>
            <dl className="space-y-2 text-sm">
              <div className="flex justify-between">
                <dt className="text-slate-500">Mensajes</dt>
                <dd className="text-slate-900 font-medium tabular-nums">
                  {totalMessages}
                </dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-slate-500">Tokens consumidos</dt>
                <dd className="text-slate-900 font-medium tabular-nums">
                  {totalTokens.toLocaleString("es-MX")}
                </dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-slate-500">Costo estimado</dt>
                <dd className="text-slate-900 font-medium tabular-nums">
                  ${totalCost.toFixed(4)}
                </dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-slate-500">Latencia promedio</dt>
                <dd className="text-slate-900 font-medium tabular-nums">
                  {(avgLatencyMs / 1000).toFixed(2)} s
                </dd>
              </div>
            </dl>
          </section>

          <section>
            <h3 className="text-xs font-semibold text-slate-500 uppercase tracking-wide mb-2">
              Contacto
            </h3>
            <dl className="space-y-2 text-sm">
              <div>
                <dt className="text-slate-500 text-xs">Nombre</dt>
                <dd className="text-slate-900">{contactName ?? "—"}</dd>
              </div>
              <div>
                <dt className="text-slate-500 text-xs">Teléfono</dt>
                <dd className="text-slate-900 font-mono">{phoneNumber}</dd>
              </div>
            </dl>
          </section>
        </div>
      </aside>
    </div>
  );
}