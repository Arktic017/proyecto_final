"use client";

import { useState, FormEvent, KeyboardEvent } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { Save, X, Loader2, Trash2 } from "lucide-react";
import {
  KNOWLEDGE_CATEGORIES,
  CATEGORY_COLOR_CLASSES,
  getCategoryMeta,
} from "./categories";
import { cn } from "@/lib/utils";

export interface KnowledgeFormData {
  title:     string;
  category:  string;
  content:   string;
  keywords:  string[];
  is_active: boolean;
}

interface KnowledgeFormProps {
  initial?:    KnowledgeFormData & { id?: string };
  canDelete?:  boolean;
}

const EMPTY: KnowledgeFormData = {
  title:     "",
  category:  "producto",
  content:   "",
  keywords:  [],
  is_active: true,
};

export function KnowledgeForm({ initial, canDelete = false }: KnowledgeFormProps) {
  const router = useRouter();
  const isEditing = Boolean(initial?.id);

  const [data, setData]       = useState<KnowledgeFormData>(initial ?? EMPTY);
  const [keywordInput, setKI] = useState("");
  const [saving, setSaving]   = useState(false);
  const [deleting, setDel]    = useState(false);
  const [error, setError]     = useState<string | null>(null);

  function addKeyword(raw: string) {
    const kw = raw.trim().toLowerCase();
    if (kw && !data.keywords.includes(kw)) {
      setData({ ...data, keywords: [...data.keywords, kw] });
    }
    setKI("");
  }

  function removeKeyword(kw: string) {
    setData({ ...data, keywords: data.keywords.filter((k) => k !== kw) });
  }

  function handleKeywordKeyDown(e: KeyboardEvent<HTMLInputElement>) {
    if (e.key === "Enter" || e.key === ",") {
      e.preventDefault();
      addKeyword(keywordInput);
    } else if (e.key === "Backspace" && keywordInput === "" && data.keywords.length > 0) {
      removeKeyword(data.keywords[data.keywords.length - 1]);
    }
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setSaving(true);
    setError(null);

    const url    = isEditing ? `/api/knowledge/${initial!.id}` : "/api/knowledge";
    const method = isEditing ? "PUT" : "POST";

    try {
      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body:    JSON.stringify(data),
      });
      if (!res.ok) {
        const body = await res.json().catch(() => ({}));
        throw new Error(body.error || "Error al guardar");
      }
      router.push("/dashboard/knowledge");
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Error desconocido");
      setSaving(false);
    }
  }

  async function handleDelete() {
    if (!initial?.id) return;
    if (!confirm(`¿Eliminar "${initial.title}"? Esta acción no se puede deshacer.`)) {
      return;
    }
    setDel(true);
    try {
      const res = await fetch(`/api/knowledge/${initial.id}`, { method: "DELETE" });
      if (!res.ok) throw new Error("No se pudo eliminar");
      router.push("/dashboard/knowledge");
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Error desconocido");
      setDel(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-5 max-w-3xl">
      {/* Título */}
      <div>
        <label className="block text-sm font-medium text-slate-700 mb-1.5">
          Título <span className="text-rose-500">*</span>
        </label>
        <input
          type="text"
          required
          value={data.title}
          onChange={(e) => setData({ ...data, title: e.target.value })}
          placeholder="Ej. Precios de instalación de CCTV"
          className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 focus:border-brand-500 focus:ring-2 focus:ring-brand-100 outline-none transition"
        />
      </div>

      {/* Categoría */}
      <div>
        <label className="block text-sm font-medium text-slate-700 mb-1.5">
          Categoría <span className="text-rose-500">*</span>
        </label>
        <div className="flex flex-wrap gap-2">
          {KNOWLEDGE_CATEGORIES.map((cat) => {
            const selected = data.category === cat.value;
            return (
              <button
                key={cat.value}
                type="button"
                onClick={() => setData({ ...data, category: cat.value })}
                className={cn(
                  "px-3 py-1.5 rounded-full text-xs font-medium border transition",
                  selected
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

      {/* Contenido */}
      <div>
        <label className="block text-sm font-medium text-slate-700 mb-1.5">
          Contenido <span className="text-rose-500">*</span>
        </label>
        <textarea
          required
          value={data.content}
          onChange={(e) => setData({ ...data, content: e.target.value })}
          rows={8}
          placeholder="Describe la información que el bot debe conocer sobre este tema..."
          className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 focus:border-brand-500 focus:ring-2 focus:ring-brand-100 outline-none transition"
        />
        <p className="text-xs text-slate-500 mt-1">
          {data.content.length} caracteres
        </p>
      </div>

      {/* Palabras clave */}
      <div>
        <label className="block text-sm font-medium text-slate-700 mb-1.5">
          Palabras clave
        </label>
        <div className="flex flex-wrap gap-1.5 items-center px-2.5 py-2 rounded-lg border border-slate-300 focus-within:border-brand-500 focus-within:ring-2 focus-within:ring-brand-100 transition min-h-[44px]">
          {data.keywords.map((kw) => (
            <span
              key={kw}
              className="inline-flex items-center gap-1 px-2 py-0.5 bg-brand-50 text-brand-700 text-xs font-medium rounded-full"
            >
              {kw}
              <button
                type="button"
                onClick={() => removeKeyword(kw)}
                className="hover:text-brand-900"
              >
                <X className="w-3 h-3" />
              </button>
            </span>
          ))}
          <input
            type="text"
            value={keywordInput}
            onChange={(e) => setKI(e.target.value)}
            onKeyDown={handleKeywordKeyDown}
            onBlur={() => addKeyword(keywordInput)}
            placeholder={data.keywords.length === 0 ? "Escribe y presiona Enter o coma..." : ""}
            className="flex-1 min-w-[150px] text-sm outline-none bg-transparent"
          />
        </div>
        <p className="text-xs text-slate-500 mt-1">
          Ayudan al bot a identificar cuándo usar esta entrada. Ej: cctv, precios, instalación
        </p>
      </div>

      {/* Activo */}
      <div className="flex items-center gap-2">
        <input
          id="is_active"
          type="checkbox"
          checked={data.is_active}
          onChange={(e) => setData({ ...data, is_active: e.target.checked })}
          className="w-4 h-4 rounded border-slate-300 text-brand-600 focus:ring-brand-500"
        />
        <label htmlFor="is_active" className="text-sm text-slate-700 cursor-pointer">
          Activo (el bot puede usar esta entrada)
        </label>
      </div>

      {/* Error */}
      {error && (
        <div className="text-sm text-rose-600 bg-rose-50 border border-rose-200 rounded-lg px-3 py-2">
          {error}
        </div>
      )}

      {/* Acciones */}
      <div className="flex items-center justify-between pt-4 border-t border-slate-200">
        <Link
          href="/dashboard/knowledge"
          className="text-sm text-slate-600 hover:text-slate-900"
        >
          Cancelar
        </Link>

        <div className="flex items-center gap-3">
          {isEditing && canDelete && (
            <button
              type="button"
              onClick={handleDelete}
              disabled={deleting || saving}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-rose-700 hover:bg-rose-50 text-sm font-medium disabled:opacity-50 transition"
            >
              {deleting ? <Loader2 className="w-4 h-4 animate-spin" /> : <Trash2 className="w-4 h-4" />}
              Eliminar
            </button>
          )}
          <button
            type="submit"
            disabled={saving || deleting}
            className="inline-flex items-center gap-1.5 px-4 py-2 bg-brand-600 hover:bg-brand-700 disabled:bg-slate-300 text-white text-sm font-medium rounded-lg transition"
          >
            {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
            {isEditing ? "Guardar cambios" : "Crear entrada"}
          </button>
        </div>
      </div>

      {/* Badge de previsualización de categoría debajo del color seleccionado */}
      {data.category && (
        <div className="text-xs text-slate-400 pt-2">
          Vista previa:{" "}
          <span
            className={cn(
              "inline-flex items-center px-2 py-0.5 rounded-full border text-xs",
              CATEGORY_COLOR_CLASSES[getCategoryMeta(data.category).color]
            )}
          >
            {getCategoryMeta(data.category).label}
          </span>
        </div>
      )}
    </form>
  );
}
