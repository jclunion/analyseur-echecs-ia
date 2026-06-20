import type { Metadata } from "next";
import { Inter, Outfit } from "next/font/google";
import "./globals.css";
import { TooltipProvider } from "@/components/ui/tooltip";

const inter = Inter({
  variable: "--font-sans",
  subsets: ["latin"],
  display: "swap",
});

const outfit = Outfit({
  variable: "--font-heading",
  subsets: ["latin"],
  display: "swap",
});

export const metadata: Metadata = {
  title: "Échecs IA - Analyseur de Parties en Temps Réel",
  description: "Analysez vos parties d'échecs PGN avec la puissance de Stockfish 10 (Web Worker) et un entraîneur virtuel IA. Diagnostic de précision et de gaffes gratuit.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="fr"
      className={`${inter.variable} ${outfit.variable} h-full antialiased dark`}
    >
      <body className="min-h-full flex flex-col bg-zinc-950 text-slate-100 selection:bg-emerald-500/20 selection:text-emerald-300">
        <TooltipProvider>{children}</TooltipProvider>
      </body>
    </html>
  );
}
