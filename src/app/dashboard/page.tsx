import {
  MessageSquare,
  Users,
  Clock,
  DollarSign,
  TrendingUp,
  UserCheck,
} from "lucide-react";
import { query } from "@/lib/db";
import { KPICard } from "@/components/KPICard";
import { MessagesChart } from "@/components/charts/MessagesChart";
import {
  formatNumber,
  formatUSD,
  formatLatency,
} from "@/lib/utils";
import type { DashboardKPIs, MessagesPerDay } from "@/types";

// Forzar render dinámico (consulta BD en cada request)
export const dynamic = "force-dynamic";

async function getDashboardData() {
  const [kpisResult, messagesResult] = await Promise.all([
    query<DashboardKPIs>("SELECT * FROM v_dashboard_kpis"),
    query<MessagesPerDay>("SELECT * FROM v_messages_per_day"),
  ]);

  return {
    kpis: kpisResult.rows[0] ?? {
      active_conversations_7d: 0,
      messages_24h: 0,
      messages_7d: 0,
      avg_latency_ms_7d: 0,
      cost_usd_7d: 0,
      tokens_7d: 0,
      new_leads_7d: 0,
      in_human_takeover: 0,
    },
    messagesPerDay: messagesResult.rows,
  };
}

export default async function DashboardHomePage() {
  const { kpis, messagesPerDay } = await getDashboardData();

  return (
    <div className="p-8 max-w-7xl mx-auto">
      <header className="mb-8">
        <h1 className="text-2xl font-semibold text-slate-900">Resumen</h1>
        <p className="text-sm text-slate-500 mt-1">
          Métricas principales del chatbot SIMEC en los últimos 7 días.
        </p>
      </header>

      {/* KPIs */}
      <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
        <KPICard
          label="Conversaciones activas"
          value={formatNumber(kpis.active_conversations_7d)}
          hint="Últimos 7 días"
          icon={MessageSquare}
          accent="brand"
        />
        <KPICard
          label="Mensajes (24 h)"
          value={formatNumber(kpis.messages_24h)}
          hint={`${formatNumber(kpis.messages_7d)} en 7 d`}
          icon={TrendingUp}
          accent="emerald"
        />
        <KPICard
          label="Latencia promedio"
          value={formatLatency(kpis.avg_latency_ms_7d)}
          hint="Respuesta del bot"
          icon={Clock}
          accent="amber"
        />
        <KPICard
          label="Costo estimado"
          value={formatUSD(Number(kpis.cost_usd_7d))}
          hint={`${formatNumber(Number(kpis.tokens_7d))} tokens`}
          icon={DollarSign}
          accent="brand"
        />
      </section>

      <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
        <KPICard
          label="Nuevos leads"
          value={formatNumber(kpis.new_leads_7d)}
          hint="Últimos 7 días"
          icon={Users}
          accent="emerald"
        />
        <KPICard
          label="En atención humana"
          value={formatNumber(kpis.in_human_takeover)}
          hint="Conversaciones activas"
          icon={UserCheck}
          accent="rose"
        />
      </section>

      {/* Gráfica */}
      <section className="grid grid-cols-1 gap-6">
        <MessagesChart data={messagesPerDay} />
      </section>

      {/* Estado de pendientes */}
      <section className="mt-8 bg-amber-50 border border-amber-200 rounded-xl p-5">
        <h3 className="text-sm font-semibold text-amber-900 mb-1">
          🚧 Módulos pendientes
        </h3>
        <p className="text-sm text-amber-800">
          Las páginas de <strong>Conversaciones</strong>, <strong>Leads</strong>,{" "}
          <strong>Conocimiento</strong> y <strong>Configuración</strong> tienen el esqueleto
          listo. Implementa cada una como parte del desarrollo iterativo de tu trabajo
          recepcional.
        </p>
      </section>
    </div>
  );
}
