"use client";

import { useState, useEffect } from "react";
import { Save, RotateCcw, Loader2, Check, AlertCircle, HelpCircle } from "lucide-react";
import { BusinessHoursEditor } from "./BusinessHoursEditor";
import type { SettingMeta } from "./settings-meta";
import { cn } from "@/lib/utils";

interface SettingEditorProps {
  meta:           SettingMeta;
  initialValue:   unknown;
  canEdit:        boolean;
  updatedAt:      string;
}

type SaveStatus = "idle" | "saving" | "saved" | "error";

export function SettingEditor({
  meta,
  initialValue,
  canEdit,
  updatedAt,
}: SettingEditorProps) {
  const [value, setValue] = useState<unknown>(initialValue);
  const [originalValue, setOriginalValue] = useState<unknown>(initialValue);
  const [status, setStatus] = useState<SaveStatus>("idle");
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [jsonError, setJsonError] = useState<string | null>(null);

  useEffect(() => {
    setValue(initialValue);
    setOriginalValue(initialValue);
  }, [initialValue]);

  const dirty = JSON.stringify(value) !== JSON.stringify(originalValue);

  async function handleSave() {
    setStatus("saving");
    setErrorMessage(null);
    try {
      const res = await fetch(`/api/settings/${meta.key}`, {
        method:  "PUT",
        headers: { "Content-Type": "application/json" },
        body:    JSON.stringify({ value }),
      });
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        throw new Error(data.error || "Error al guardar");
      }
      setOriginalValue(value);
      setStatus("saved");
      setTimeout(() => setStatus("idle"), 2500);
    } catch (err) {
      setStatus("error");
      setErrorMessage(err instanceof Error ? err.message : "Error desconocido");
    }
  }

  function handleReset() {
    setValue(originalValue);
    setJsonError(null);
    setStatus("idle");
  }

  function renderEditor() {
    if (!canEdit) {
      // Modo solo lectura
      return (
        <pre className="bg-slate-50 border border-slate-200 rounded-lg p-3 text-xs text-slate-700 overflow-x-auto whitespace-pre-wrap">
          {typeof value === "string" ? value : JSON.stringify(value, null, 2)}
        </pre>
      );
    }

    switch (meta.kind) {
      case "text":
        return (
          <input
            type="text"
            value={typeof value === "string" ? value : ""}
            onChange={(e) => setValue(e.target.value)}
            className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 focus:border-brand-500 focus:ring-2 focus:ring-brand-100 outline-none transition"
          />
        );

      case "long_text":
        return (
          <textarea
            value={typeof value === "string" ? value : ""}
            onChange={(e) => setValue(e.target.value)}
            rows={8}
            className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 focus:border-brand-500 focus:ring-2 focus:ring-brand-100 outline-none transition font-mono"
          />
        );

      case "number":
        return (
          <input
            type="number"
            value={typeof value === "number" ? value : 0}
            onChange={(e) => setValue(Number(e.target.value))}
            className="w-32 px-3 py-2 text-sm rounded-lg border border-slate-300 focus:border-brand-500 focus:ring-2 focus:ring-brand-100 outline-none transition tabular-nums"
          />
        );

      case "business_hours":
        return (
          <div className="bg-slate-50 border border-slate-200 rounded-lg p-4">
            <BusinessHoursEditor
              // eslint-disable-next-line @typescript-eslint/no-explicit-any
              value={value as any}
              onChange={(newVal) => setValue(newVal)}
            />
          </div>
        );

      case "json":
      default:
        return (
          <div>
            <textarea
              value={
                typeof value === "string"
                  ? value
                  : JSON.stringify(value, null, 2)
              }
              onChange={(e) => {
                const text = e.target.value;
                try {
                  setValue(JSON.parse(text));
                  setJsonError(null);
                } catch {
                  setValue(text);
                  setJsonError("JSON inválido");
                }
              }}
              rows={6}
              className={cn(
                "w-full px-3 py-2 text-sm rounded-lg border outline-none transition font-mono",
                jsonError
                  ? "border-rose-300 focus:border-rose-500 focus:ring-2 focus:ring-rose-100"
                  : "border-slate-300 focus:border-brand-500 focus:ring-2 focus:ring-brand-100"
              )}
            />
            {jsonError && (
              <p className="text-xs text-rose-600 mt-1">{jsonError}</p>
            )}
          </div>
        );
    }
  }

  return (
    <div className="bg-white border border-slate-200 rounded-xl p-5">
      {/* Encabezado */}
      <div className="flex items-start justify-between mb-3">
        <div className="flex-1 min-w-0 pr-4">
          <h3 className="font-medium text-slate-900 text-sm">{meta.label}</h3>
          <p className="text-xs text-slate-500 mt-0.5">{meta.description}</p>
          <p className="text-[11px] text-slate-400 mt-1 font-mono">{meta.key}</p>
        </div>
        {meta.help && (
          <div className="group relative shrink-0">
            <HelpCircle className="w-4 h-4 text-slate-400 group-hover:text-navy-600 transition" />
            <div className="absolute right-0 top-6 w-64 p-2.5 bg-navy-900 text-white text-xs rounded-lg opacity-0 invisible group-hover:opacity-100 group-hover:visible transition pointer-events-none z-10">
              {meta.help}
            </div>
          </div>
        )}
      </div>

      {/* Editor */}
      <div className="mb-3">{renderEditor()}</div>

      {/* Pie con metadatos + acciones */}
      <div className="flex items-center justify-between gap-3 text-xs">
        <span className="text-slate-400">
          Última edición:{" "}
          {new Date(updatedAt).toLocaleString("es-MX", {
            dateStyle: "short",
            timeStyle: "short",
          })}
        </span>

        {canEdit && (
          <div className="flex items-center gap-2">
            {status === "saved" && (
              <span className="inline-flex items-center gap-1 text-emerald-600 font-medium">
                <Check className="w-3.5 h-3.5" /> Guardado
              </span>
            )}
            {status === "error" && (
              <span className="inline-flex items-center gap-1 text-rose-600 font-medium">
                <AlertCircle className="w-3.5 h-3.5" />
                {errorMessage}
              </span>
            )}

            <button
              type="button"
              onClick={handleReset}
              disabled={!dirty || status === "saving"}
              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-slate-600 hover:bg-slate-100 disabled:opacity-40 disabled:cursor-not-allowed transition"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              Descartar
            </button>

            <button
              type="button"
              onClick={handleSave}
              disabled={!dirty || status === "saving" || jsonError !== null}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-brand-600 hover:bg-brand-700 text-white font-medium disabled:bg-slate-300 disabled:cursor-not-allowed transition"
            >
              {status === "saving" ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
              ) : (
                <Save className="w-3.5 h-3.5" />
              )}
              Guardar
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
