import Link from "next/link";
import { notFound } from "next/navigation";
import { getServerSession } from "next-auth";
import { ArrowLeft } from "lucide-react";
import { authOptions } from "@/lib/auth";
import { query } from "@/lib/db";
import { KnowledgeForm } from "@/components/knowledge/KnowledgeForm";

export const dynamic = "force-dynamic";

interface KnowledgeRow {
  id:        string;
  title:     string;
  category:  string;
  content:   string;
  keywords:  string[];
  is_active: boolean;
}

async function getEntry(id: string): Promise<KnowledgeRow | null> {
  const { rows } = await query<KnowledgeRow>(
    `SELECT id, title, category, content, keywords, is_active
       FROM knowledge_base
      WHERE id = $1::uuid`,
    [id]
  );
  return rows[0] ?? null;
}

export default async function EditKnowledgePage({
  params,
}: {
  params: { id: string };
}) {
  const session = await getServerSession(authOptions);
  const role = (session?.user as { role?: string })?.role ?? "viewer";
  const canDelete = role === "admin";

  const entry = await getEntry(params.id);
  if (!entry) notFound();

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
        <h1 className="text-2xl font-semibold text-slate-900">Editar entrada</h1>
        <p className="text-sm text-slate-500 mt-1">
          Modifica la información o actívala/desactívala para el bot.
        </p>
      </header>

      <KnowledgeForm
        initial={{
          id:        entry.id,
          title:     entry.title,
          category:  entry.category,
          content:   entry.content,
          keywords:  entry.keywords ?? [],
          is_active: entry.is_active,
        }}
        canDelete={canDelete}
      />
    </div>
  );
}
