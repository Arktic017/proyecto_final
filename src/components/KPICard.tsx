import { LucideIcon } from "lucide-react";
import { cn } from "@/lib/utils";

interface KPICardProps {
  label: string;
  value: string;
  hint?: string;
  trend?: { value: number; positive: boolean };
  icon?: LucideIcon;
  accent?: "brand" | "emerald" | "amber" | "rose";
}

const accentStyles: Record<NonNullable<KPICardProps["accent"]>, string> = {
  brand:   "bg-brand-50 text-brand-600",
  emerald: "bg-emerald-50 text-emerald-600",
  amber:   "bg-amber-50 text-amber-600",
  rose:    "bg-rose-50 text-rose-600",
};

export function KPICard({
  label,
  value,
  hint,
  trend,
  icon: Icon,
  accent = "brand",
}: KPICardProps) {
  return (
    <div className="bg-white rounded-xl border border-slate-200 p-5">
      <div className="flex items-start justify-between mb-3">
        <span className="text-sm font-medium text-slate-500">{label}</span>
        {Icon && (
          <div className={cn("w-8 h-8 rounded-lg flex items-center justify-center", accentStyles[accent])}>
            <Icon className="w-4 h-4" />
          </div>
        )}
      </div>
      <div className="text-2xl font-semibold text-slate-900 tabular-nums">{value}</div>
      <div className="flex items-center gap-2 mt-1.5">
        {trend && (
          <span
            className={cn(
              "text-xs font-medium",
              trend.positive ? "text-emerald-600" : "text-rose-600"
            )}
          >
            {trend.positive ? "▲" : "▼"} {Math.abs(trend.value)}%
          </span>
        )}
        {hint && <span className="text-xs text-slate-500">{hint}</span>}
      </div>
    </div>
  );
}
