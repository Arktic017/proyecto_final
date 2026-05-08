import { query } from "@/lib/db";
import { Settings } from "lucide-react";

export const dynamic = "force-dynamic";

interface Setting {
  key: string;
  value: unknown;
  description: string | null;
  updated_at: string;
}

async function getSettings() {
  const { rows } = await query<Setting>(
    "SELECT key, value, description, updated_at FROM settings ORDER BY key"
  );
  return rows;
}

export default async function SettingsPage() {
  const settings = await getSettings();

  return (
    <div className="p-8 max-w-5xl mx-auto">
      <header className="mb-6">
        <h1 className="text-2xl font-semibold text-slate-900">Configuración</h1>
        <p className="text-sm text-slate-500 mt-1">
          Parámetros del bot. Estos valores son leídos por el flujo de n8n en cada interacción.
        </p>
      </header>

      <div className="bg-white border border-slate-200 rounded-xl divide-y divide-slate-100">
        {settings.map((s) => (
          <div key={s.key} className="p-5">
            <div className="flex items-start gap-3 mb-2">
              <Settings className="w-4 h-4 text-slate-400 mt-0.5" />
              <div className="flex-1">
                <h3 className="font-medium text-slate-900 text-sm font-mono">{s.key}</h3>
                {s.description && (
                  <p className="text-xs text-slate-500 mt-0.5">{s.description}</p>
                )}
              </div>
            </div>
            <pre className="bg-slate-50 border border-slate-200 rounded-lg p-3 text-xs text-slate-700 overflow-x-auto">
              {JSON.stringify(s.value, null, 2)}
            </pre>
          </div>
        ))}
      </div>

      <div className="mt-6 bg-amber-50 border border-amber-200 rounded-xl p-5">
        <h3 className="text-sm font-semibold text-amber-900 mb-1">📝 Por implementar</h3>
        <p className="text-sm text-amber-800">
          Editor inline para cada setting con validación según su tipo (string, JSON,
          horarios), confirmación, y registro en <code className="font-mono">audit_log</code>.
        </p>
      </div>
    </div>
  );
}
