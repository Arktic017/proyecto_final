import Link from "next/link";
import { Plus, BookOpen, ChevronRight } from "lucide-react";
import { query } from "@/lib/db";
import {
  CATEGORY_COLOR_CLASSES,
  getCategoryMeta,
} from "@/components/knowledge/categories";
import { KnowledgeFilters } from "@/components/knowledge/KnowledgeFilters";
import { cn } from "@/lib/utils";

export const dynamic = "force-dynamic";

interface KnowledgeRow {
  id:         string;
  title:      string;
  category:   string;
  content:    string;
  keywords:   string[];
  is_active:  boolean;
  updated_at: string;
}

async function getKnowledge(q?: string, category?: string): Promise<KnowledgeRow[]> {
  const conditions: string[] = [];
  const args: unknown[] = [];

  if (q) {
    args.push(`%${q}%`);
    conditions.push(`(title ILIKE $${args.length} OR content ILIKE $${args.length})`);
  }
  if (category) {
    args.push(category);
    conditions.push(`category = $${args.length}`);
  }

  const where = conditions.length > 0 ? `WHERE ${conditions.join(" AND ")}` : "";

  const { rows } = await query<KnowledgeRow>(
    `SELECT id, title, category, content, keywords, is_active, updated_at
       FROM knowledge_base
       ${where}
       ORDER BY updated_at DESC`,
    args
  );
  return rows;
}

export default async function KnowledgePage({
  searchParams,
}: {
  searchParams: { q?: string; category?: string };
}) {
  const entries = await getKnowledge(searchParams.q, searchParams.category);

  return (
    <div className="p-8 max-w-5xl mx-auto">
      <header className="flex items-start justify-between mb-6 gap-4">
        <div>
          <h1 className="text-2xl font-semibold text-slate-900">
            Base de conocimiento
          </h1>
          <p className="text-sm text-slate-500 mt-1">
            Información que el bot conoce sobre SIMEC: productos, precios, FAQs y soporte.
          </p>
        </div>
        <Link
          href="/dashboard/knowledge/new"
          className="inline-flex items-center gap-1.5 px-3 py-2 bg-brand-600 hover:bg-brand-700 text-white text-sm font-medium rounded-lg transition shrink-0"
        >
          <Plus className="w-4 h-4" />
          Nueva entrada
        </Link>
      </header>

      <KnowledgeFilters />

      {entries.length === 0 ? (
        <div className="bg-white border border-slate-200 rounded-xl p-12 text-center">
          <BookOpen className="w-10 h-10 text-slate-300 mx-auto mb-3" />
          <h3 className="text-sm font-medium text-slate-900 mb-1">
            {searchParams.q || searchParams.category
              ? "No se encontraron entradas con esos filtros"
              : "Aún no hay entradas en la base de conocimiento"}
          </h3>
          <p className="text-sm text-slate-500 max-w-md mx-auto mb-4">
            {searchParams.q || searchParams.category
              ? "Prueba quitando los filtros o usando otros términos."
              : "Crea tu primera entrada para que el bot tenga información que ofrecer."}
          </p>
          {!searchParams.q && !searchParams.category && (
            <Link
              href="/dashboard/knowledge/new"
              className="inline-flex items-center gap-1.5 px-3 py-2 bg-brand-600 hover:bg-brand-700 text-white text-sm font-medium rounded-lg transition"
            >
              <Plus className="w-4 h-4" />
              Crear primera entrada
            </Link>
          )}
        </div>
      ) : (
        <>
          <p className="text-xs text-slate-500 mb-3">
            {entries.length} {entries.length === 1 ? "entrada" : "entradas"}
          </p>
          <div className="space-y-2">
            {entries.map((entry) => {
              const meta = getCategoryMeta(entry.category);
              return (
                <Link
                  key={entry.id}
                  href={`/dashboard/knowledge/${entry.id}/edit`}
                  className="block bg-white border border-slate-200 hover:border-brand-300 hover:shadow-sm rounded-xl p-4 transition group"
                >
                  <div className="flex items-start gap-3">
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 mb-1.5 flex-wrap">
                        <span
                          className={cn(
                            "inline-flex items-center px-2 py-0.5 rounded-full border text-[11px] font-medium",
                            CATEGORY_COLOR_CLASSES[meta.color]
                          )}
                        >
                          {meta.label}
                        </span>
                        {!entry.is_active && (
                          <span className="inline-flex items-center px-2 py-0.5 rounded-full bg-slate-100 text-slate-600 text-[11px] font-medium border border-slate-200">
                            Inactiva
                          </span>
                        )}
                      </div>
                      <h3 className="font-medium text-slate-900 group-hover:text-brand-700 mb-1">
                        {entry.title}
                      </h3>
                      <p className="text-sm text-slate-500 line-clamp-2">
                        {entry.content}
                      </p>
                      {entry.keywords.length > 0 && (
                        <div className="flex flex-wrap gap-1 mt-2">
                          {entry.keywords.slice(0, 5).map((kw) => (
                            <span
                              key={kw}
                              className="text-[10px] text-slate-500 bg-slate-100 px-1.5 py-0.5 rounded"
                            >
                              {kw}
                            </span>
                          ))}
                          {entry.keywords.length > 5 && (
                            <span className="text-[10px] text-slate-400">
                              +{entry.keywords.length - 5}
                            </span>
                          )}
                        </div>
                      )}
                    </div>
                    <ChevronRight className="w-4 h-4 text-slate-300 group-hover:text-brand-600 mt-1 shrink-0" />
                  </div>
                </Link>
              );
            })}
          </div>
        </>
      )}
    </div>
  );
}
