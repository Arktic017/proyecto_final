import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { query } from "@/lib/db";
import { SettingEditor } from "@/components/settings/SettingEditor";
import {
  SETTINGS_META,
  CATEGORY_LABELS,
  type SettingMeta,
} from "@/components/settings/settings-meta";
import { ShieldAlert } from "lucide-react";

export const dynamic = "force-dynamic";

interface SettingRow {
  key:        string;
  value:      unknown;
  updated_at: string;
}

async function getSettings(): Promise<SettingRow[]> {
  const { rows } = await query<SettingRow>(
    "SELECT key, value, updated_at FROM settings ORDER BY key"
  );
  return rows;
}

export default async function SettingsPage() {
  const session = await getServerSession(authOptions);
  const role = (session?.user as { role?: string })?.role ?? "viewer";
  const canEdit = role === "admin";

  const settings = await getSettings();

  // Agrupar por categoría según el metadata
  const grouped = new Map<SettingMeta["category"], Array<{ meta: SettingMeta; row: SettingRow }>>();
  const orphans: SettingRow[] = [];

  for (const row of settings) {
    const meta = SETTINGS_META[row.key];
    if (!meta) {
      orphans.push(row);
      continue;
    }
    if (!grouped.has(meta.category)) grouped.set(meta.category, []);
    grouped.get(meta.category)!.push({ meta, row });
  }

  return (
    <div className="p-8 max-w-4xl mx-auto">
      <header className="mb-6">
        <h1 className="text-2xl font-semibold text-slate-900">Configuración</h1>
        <p className="text-sm text-slate-500 mt-1">
          Parámetros del bot. Estos valores son leídos por el flujo de n8n en cada interacción.
        </p>
      </header>

      {!canEdit && (
        <div className="mb-6 flex items-start gap-2.5 bg-amber-50 border border-amber-200 rounded-xl p-4">
          <ShieldAlert className="w-4 h-4 text-amber-700 mt-0.5 shrink-0" />
          <div className="text-sm text-amber-900">
            Estás viendo la configuración en modo solo lectura. Para editar
            estos valores necesitas el rol <strong>admin</strong>.
          </div>
        </div>
      )}

      {/* Settings agrupados por categoría */}
      {Array.from(grouped.entries()).map(([category, items]) => (
        <section key={category} className="mb-8">
          <h2 className="text-xs font-semibold text-slate-500 uppercase tracking-wide mb-3">
            {CATEGORY_LABELS[category]}
          </h2>
          <div className="space-y-3">
            {items.map(({ meta, row }) => (
              <SettingEditor
                key={meta.key}
                meta={meta}
                initialValue={row.value}
                canEdit={canEdit}
                updatedAt={row.updated_at}
              />
            ))}
          </div>
        </section>
      ))}

      {/* Settings sin metadata (por compatibilidad futura) */}
      {orphans.length > 0 && (
        <section className="mb-8">
          <h2 className="text-xs font-semibold text-slate-500 uppercase tracking-wide mb-3">
            Otros parámetros
          </h2>
          <div className="space-y-3">
            {orphans.map((row) => (
              <div
                key={row.key}
                className="bg-white border border-slate-200 rounded-xl p-5"
              >
                <h3 className="font-mono text-sm font-medium text-slate-900 mb-2">
                  {row.key}
                </h3>
                <pre className="bg-slate-50 border border-slate-200 rounded-lg p-3 text-xs text-slate-700 overflow-x-auto">
                  {JSON.stringify(row.value, null, 2)}
                </pre>
              </div>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
