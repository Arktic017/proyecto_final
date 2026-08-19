import { Bot, User, UserCog } from "lucide-react";
import { format, parseISO } from "date-fns";
import { es } from "date-fns/locale";
import { cn, formatLatency } from "@/lib/utils";

export interface MessageData {
  id: string;
  direction: "inbound" | "outbound";
  sender_role: "user" | "bot" | "agent" | "system";
  content: string;
  tokens_in: number;
  tokens_out: number;
  latency_ms: number;
  cost_usd: number;
  intent: string | null;
  created_at: string;
}

interface MessageBubbleProps {
  message: MessageData;
}

export function MessageBubble({ message }: MessageBubbleProps) {
  const isInbound = message.direction === "inbound";
  const isAgent   = message.sender_role === "agent";
  const isBot     = message.sender_role === "bot";

  if (message.sender_role === "system") {
    return (
      <div className="flex justify-center my-2">
        <div className="text-xs text-slate-500 bg-slate-100 px-3 py-1 rounded-full">
          {message.content}
        </div>
      </div>
    );
  }

  const timestamp =
    typeof message.created_at === "string"
      ? parseISO(message.created_at)
      : new Date(message.created_at);

  return (
    <div className={cn("flex gap-2 mb-3", isInbound ? "justify-start" : "justify-end")}>
      {isInbound && (
        <div className="w-8 h-8 rounded-full bg-slate-200 flex items-center justify-center shrink-0 mt-auto">
          <User className="w-4 h-4 text-slate-600" />
        </div>
      )}

      <div className={cn("max-w-[70%] flex flex-col", isInbound ? "items-start" : "items-end")}>
        <div
          className={cn(
            "text-xs font-medium mb-1 flex items-center gap-1",
            isAgent && "text-amber-700"
          )}
        >
          {isAgent && <UserCog className="w-3 h-3" />}
          {isAgent && "Agente humano"}
          {isBot && <span className="text-navy-700">SIMEC Bot</span>}
        </div>

        <div
          className={cn(
            "px-3.5 py-2 rounded-2xl text-sm break-words shadow-sm",
            isInbound
              ? "bg-white border border-slate-200 text-slate-900 rounded-bl-md"
              : isAgent
              ? "bg-amber-50 border border-amber-200 text-amber-950 rounded-br-md"
              : "bg-navy-600 text-white rounded-br-md"
          )}
        >
          <div className="whitespace-pre-wrap">{message.content}</div>
        </div>

       <div className="flex items-center gap-2 mt-1 text-[10px] text-slate-400">
          <span>{format(timestamp, "HH:mm · d MMM", { locale: es })}</span>
          {isBot && message.latency_ms > 0 && (
            <span className="bg-slate-100 px-1.5 py-0.5 rounded">
              {formatLatency(message.latency_ms)}
            </span>
          )}
          {message.intent && (
            <span className="bg-navy-50 text-navy-700 px-1.5 py-0.5 rounded">
              {message.intent}
            </span>
          )}
        </div>
      </div>

      {!isInbound && (
        <div
          className={cn(
            "w-8 h-8 rounded-full flex items-center justify-center shrink-0 mt-auto",
            isAgent ? "bg-amber-100" : "bg-navy-100"
          )}
        >
          {isAgent ? (
            <UserCog className="w-4 h-4 text-amber-700" />
          ) : (
            <Bot className="w-4 h-4 text-navy-700" />
          )}
        </div>
      )}
    </div>
  );
}