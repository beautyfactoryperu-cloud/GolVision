import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";
import { Sidebar } from "@/components/layout/Sidebar";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "Golvisión — Apuestas inteligentes con IA",
  description:
    "Golvisión analiza equipos, cuotas, lesiones y valor esperado para generar picks con edge positivo durante el Mundial 2026",
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html
      lang="es"
      className={`${geistSans.variable} ${geistMono.variable} dark`}
    >
      <body className="gv-shell">
        <Sidebar />
        <div className="gv-main">
          {children}
        </div>
      </body>
    </html>
  );
}
