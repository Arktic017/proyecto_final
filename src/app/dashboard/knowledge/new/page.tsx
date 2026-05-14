import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { KnowledgeForm } from "@/components/knowledge/KnowledgeForm";

export default function NewKnowledgePage() {
  return (
    <div className="p-8 max-w-5xl mx-auto">
      <div className="mb-2">
        <Link
          href="/dashboard/knowledge"
          className="inline-flex items-center gap-1.5 text-sm text-slate-500 hover:text-brand-700 transition"
        >
          <ArrowLeft className="w-4 h-4" />
          Volver
        </Link>
      </div>
      <header className="mb-6">
        <h1 className="text-2xl font-semibold text-slate-900">Nueva entrada</h1>
        <p className="text-sm text-slate-500 mt-1">
          Agrega información que el bot debe conocer sobre SIMEC.
        </p>
      </header>

      <KnowledgeForm />
    </div>
  );
}
