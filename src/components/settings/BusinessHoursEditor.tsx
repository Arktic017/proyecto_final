"use client";

import { useState, useEffect } from "react";
import { cn } from "@/lib/utils";

interface DaySchedule {
  open:  string;
  close: string;
}

interface BusinessHoursValue {
  timezone:   string;
  monday:     DaySchedule | null;
  tuesday:    DaySchedule | null;
  wednesday:  DaySchedule | null;
  thursday:   DaySchedule | null;
  friday:     DaySchedule | null;
  saturday:   DaySchedule | null;
  sunday:     DaySchedule | null;
}

const DAYS: Array<{ key: keyof BusinessHoursValue; label: string }> = [
  { key: "monday",    label: "Lunes"     },
  { key: "tuesday",   label: "Martes"    },
  { key: "wednesday", label: "Miércoles" },
  { key: "thursday",  label: "Jueves"    },
  { key: "friday",    label: "Viernes"   },
  { key: "saturday",  label: "Sábado"    },
  { key: "sunday",    label: "Domingo"   },
];

interface BusinessHoursEditorProps {
  value: BusinessHoursValue;
  onChange: (newValue: BusinessHoursValue) => void;
}

export function BusinessHoursEditor({ value, onChange }: BusinessHoursEditorProps) {
  const [local, setLocal] = useState<BusinessHoursValue>(value);

  useEffect(() => setLocal(value), [value]);

  function updateDay(day: keyof BusinessHoursValue, schedule: DaySchedule | null) {
    const next = { ...local, [day]: schedule };
    setLocal(next);
    onChange(next);
  }

  return (
    <div className="space-y-2">
      <div className="text-xs text-slate-500 mb-2">
        Zona horaria: <span className="font-mono">{local.timezone}</span>
      </div>
      {DAYS.map(({ key, label }) => {
        const schedule = local[key] as DaySchedule | null;
        const isOpen = schedule !== null;
        return (
          <div
            key={key}
            className="flex items-center gap-3 py-2 border-b border-slate-100 last:border-0"
          >
            <label className="flex items-center gap-2 w-32 shrink-0 text-sm">
              <input
                type="checkbox"
                checked={isOpen}
                onChange={(e) =>
                  updateDay(
                    key,
                    e.target.checked ? { open: "09:00", close: "18:00" } : null
                  )
                }
                className="w-4 h-4 rounded border-slate-300 text-brand-600 focus:ring-brand-500"
              />
              <span className={cn(isOpen ? "text-slate-900" : "text-slate-400")}>
                {label}
              </span>
            </label>
            {isOpen && schedule ? (
              <div className="flex items-center gap-2 text-sm">
                <input
                  type="time"
                  value={schedule.open}
                  onChange={(e) =>
                    updateDay(key, { ...schedule, open: e.target.value })
                  }
                  className="px-2 py-1 border border-slate-300 rounded text-sm focus:border-brand-500 focus:ring-1 focus:ring-brand-100 outline-none"
                />
                <span className="text-slate-400">a</span>
                <input
                  type="time"
                  value={schedule.close}
                  onChange={(e) =>
                    updateDay(key, { ...schedule, close: e.target.value })
                  }
                  className="px-2 py-1 border border-slate-300 rounded text-sm focus:border-brand-500 focus:ring-1 focus:ring-brand-100 outline-none"
                />
              </div>
            ) : (
              <span className="text-sm text-slate-400 italic">Cerrado</span>
            )}
          </div>
        );
      })}
    </div>
  );
}
