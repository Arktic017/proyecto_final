/**
 * Catálogo de categorías de la base de conocimiento de SIMEC.
 *
 * Centralizado aquí para que:
 * 1. La UI muestre las opciones consistentemente.
 * 2. Los filtros y agrupaciones usen los mismos valores.
 * 3. Al agregar una categoría, solo se modifica este archivo.
 */

export interface KnowledgeCategory {
  value: string;
  label: string;
  color: "blue" | "emerald" | "amber" | "rose" | "violet" | "slate";
}

export const KNOWLEDGE_CATEGORIES: KnowledgeCategory[] = [
  { value: "producto",     label: "Productos / Servicios", color: "blue"    },
  { value: "precio",       label: "Precios",               color: "emerald" },
  { value: "faq",          label: "Preguntas frecuentes",  color: "violet"  },
  { value: "soporte",      label: "Soporte técnico",       color: "amber"   },
  { value: "general",      label: "Información general",   color: "slate"   },
  { value: "promocion",    label: "Promociones",           color: "rose"    },
];

export function getCategoryMeta(value: string): KnowledgeCategory {
  return (
    KNOWLEDGE_CATEGORIES.find((c) => c.value === value) ?? {
      value,
      label: value,
      color: "slate",
    }
  );
}

export const CATEGORY_COLOR_CLASSES: Record<
  KnowledgeCategory["color"],
  string
> = {
  blue:    "bg-blue-50 text-blue-700 border-blue-200",
  emerald: "bg-emerald-50 text-emerald-700 border-emerald-200",
  amber:   "bg-amber-50 text-amber-700 border-amber-200",
  rose:    "bg-rose-50 text-rose-700 border-rose-200",
  violet:  "bg-violet-50 text-violet-700 border-violet-200",
  slate:   "bg-slate-100 text-slate-700 border-slate-200",
};
