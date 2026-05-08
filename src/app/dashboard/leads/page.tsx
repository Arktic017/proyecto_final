import { Construction } from "lucide-react";

export default function LeadsPage() {
  return (
    <div className="p-8 max-w-7xl mx-auto">
      <header className="mb-6">
        <h1 className="text-2xl font-semibold text-slate-900">Leads</h1>
        <p className="text-sm text-slate-500 mt-1">
          Prospectos calificados extraídos automáticamente de las conversaciones.
        </p>
      </header>

      <div className="bg-white border border-slate-200 rounded-xl p-12 text-center">
        <Construction className="w-10 h-10 text-amber-400 mx-auto mb-3" />
        <h3 className="font-medium text-slate-900 mb-1">Módulo en construcción</h3>
        <p className="text-sm text-slate-500 max-w-md mx-auto">
          Aquí desarrollarás la tabla de leads con filtros, exportación a CSV y la
          integración con la lógica de extracción automática desde n8n.
        </p>
      </div>
    </div>
  );
}
