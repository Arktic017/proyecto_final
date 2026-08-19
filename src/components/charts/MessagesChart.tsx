"use client";

import {
  ResponsiveContainer,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
} from "recharts";
import { format } from "date-fns";
import { es } from "date-fns/locale";
import type { MessagesPerDay } from "@/types";

interface MessagesChartProps {
  data: MessagesPerDay[];
}

export function MessagesChart({ data }: MessagesChartProps) {
  const chartData = data.map((d) => ({
    day:       format(new Date(d.day), "d MMM", { locale: es }),
    Entrantes: d.inbound_count,
    Salientes: d.outbound_count,
  }));

  return (
    <div className="bg-white rounded-xl border border-slate-200 p-5">
      <div className="mb-4">
        <h3 className="text-sm font-semibold text-slate-900">Mensajes por día</h3>
        <p className="text-xs text-slate-500 mt-0.5">Últimos 30 días</p>
      </div>
      <div className="h-72">
        <ResponsiveContainer width="100%" height="100%">
          <AreaChart data={chartData} margin={{ top: 5, right: 10, left: -10, bottom: 0 }}>
            <defs>
              <linearGradient id="inGrad" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%"   stopColor="#F25A5F" stopOpacity={0.45} />
                <stop offset="100%" stopColor="#F25A5F" stopOpacity={0.02} />
              </linearGradient>
              <linearGradient id="outGrad" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%"   stopColor="#6065D2" stopOpacity={0.45} />
                <stop offset="100%" stopColor="#6065D2" stopOpacity={0.02} />
              </linearGradient>
            </defs>
            <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" vertical={false} />
            <XAxis dataKey="day" tick={{ fontSize: 11, fill: "#64748b" }} axisLine={false} tickLine={false} />
            <YAxis tick={{ fontSize: 11, fill: "#64748b" }} axisLine={false} tickLine={false} />
            <Tooltip
              contentStyle={{
                background: "white",
                border: "1px solid #e5e7eb",
                borderRadius: 8,
                fontSize: 12,
              }}
            />
            <Legend wrapperStyle={{ fontSize: 12 }} />
            <Area type="monotone" dataKey="Entrantes" stroke="#EE2B31" strokeWidth={2} fill="url(#inGrad)" />
            <Area type="monotone" dataKey="Salientes" stroke="#6065D2" strokeWidth={2} fill="url(#outGrad)" />
          </AreaChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}