import type { Metadata } from "next";
import type { ReactNode } from "react";
import { Providers } from "./providers";
import "./globals.css";

export const metadata: Metadata = {
  title: "Sello · Verifica, sella y detecta alteraciones",
  description:
    "Sella la huella SHA-256 de tus archivos, detecta cambios y verifica su integridad en Avalanche Fuji sin subir nada a un servidor.",
};

export default function RootLayout({
  children,
}: Readonly<{ children: ReactNode }>) {
  return (
    <html lang="es">
      <body className="min-h-screen font-sans text-slate-900 antialiased">
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}