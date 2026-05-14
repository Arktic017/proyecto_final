"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { Search, X } from "lucide-react";
import {
  KNOWLEDGE_CATEGORIES,
  CATEGORY_COLOR_CLASSES,
} from "./categories";
import { cn } from "@/lib/utils";

export function KnowledgeFilters() {
  const router = useRouter();
  const params = useSearchParams();

  const currentQ        = params.get("q")        ?? "";
  const currentCategory = params.get("category") ?? "";

  function updateParam(key: string, value: string | null) {
    const next = new URLSearchParams(params.toString());
    if (value === null || value === "") {
      next.delete(key);
    } else {
      next.set(key, value);
    }
    router.push(`/dashboard/knowledge?${next.toString()}`);
  }

  return (
    <div className="space-y-3 mb-5">
      {/* Buscador */}
      <div className="relative">
        <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
        <input
          type="text"
          defaultValue={currentQ}
          placeholder="Buscar por título o contenido..."
          onKeyDown={(e) => {
            if (e.key === "Enter") {
              updateParam("q", e.currentTarget.value);
            }
          }}
          className="w-full pl-9 pr-9 py-2 text-sm rounded-lg border border-slate-300 focus:border-brand-500 focus:ring-2 focus:ring-brand-100 outline-none transition"
        />
        {currentQ && (
          <button
            onClick={() => updateParam("q", null)}
            className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
          >
            <X className="w-4 h-4" />
          </button>
        )}
      </div>

      {/* Filtros de categoría */}
      <div className="flex flex-wrap gap-2">
        <button
          onClick={() => updateParam("category", null)}
          className={cn(
            "px-3 py-1 rounded-full text-xs font-medium border transition",
            currentCategory === ""
              ? "bg-slate-900 text-white border-slate-900"
              : "bg-white text-slate-600 border-slate-300 hover:bg-slate-50"
          )}
        >
          Todas
        </button>
        {KNOWLEDGE_CATEGORIES.map((cat) => {
          const active = currentCategory === cat.value;
          return (
            <button
              key={cat.value}
              onClick={() => updateParam("category", cat.value)}
              className={cn(
                "px-3 py-1 rounded-full text-xs font-medium border transition",
                active
                  ? CATEGORY_COLOR_CLASSES[cat.color] + " ring-2 ring-offset-1 ring-brand-300"
                  : "bg-white text-slate-600 border-slate-300 hover:bg-slate-50"
              )}
            >
              {cat.label}
            </button>
          );
        })}
      </div>
    </div>
  );
}
