import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "SIMEC Dashboard",
  description: "Administración y métricas del chatbot WhatsApp de SIMEC",
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="es">
      <body>{children}</body>
    </html>
  );
}
