import { redirect } from "next/navigation";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { Sidebar } from "@/components/Sidebar";

export default async function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const session = await getServerSession(authOptions);
  if (!session?.user) {
    redirect("/login");
  }

  return (
    <div className="flex min-h-screen">
      <Sidebar
        userName={session.user.name ?? "Usuario"}
        userRole={(session.user as { role?: string }).role ?? "viewer"}
      />
      <main className="flex-1 min-w-0">{children}</main>
    </div>
  );
}
