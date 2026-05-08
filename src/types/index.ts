/** Tipos compartidos del dominio SIMEC */

export type UserRole = "admin" | "agent" | "viewer";

export interface User {
  id: string;
  email: string;
  full_name: string;
  role: UserRole;
  is_active: boolean;
  last_login_at: string | null;
  created_at: string;
}

export type ConversationStatus = "active" | "closed" | "blocked";

export interface Conversation {
  id: string;
  phone_number: string;
  contact_name: string | null;
  status: ConversationStatus;
  human_takeover: boolean;
  assigned_user_id: string | null;
  lead_score: number;
  tags: string[];
  first_message_at: string;
  last_message_at: string;
  closed_at: string | null;
  notes: string | null;
}

export type MessageDirection = "inbound" | "outbound";
export type SenderRole = "user" | "bot" | "agent" | "system";

export interface Message {
  id: string;
  conversation_id: string;
  whatsapp_message_id: string | null;
  direction: MessageDirection;
  sender_role: SenderRole;
  content: string;
  intent: string | null;
  tokens_in: number;
  tokens_out: number;
  latency_ms: number;
  cost_usd: number;
  metadata: Record<string, unknown>;
  created_at: string;
}

export interface DashboardKPIs {
  active_conversations_7d: number;
  messages_24h: number;
  messages_7d: number;
  avg_latency_ms_7d: number;
  cost_usd_7d: number;
  tokens_7d: number;
  new_leads_7d: number;
  in_human_takeover: number;
}

export interface MessagesPerDay {
  day: string;
  inbound_count: number;
  outbound_count: number;
  total: number;
}
