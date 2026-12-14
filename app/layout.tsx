import { Fraunces, Inter } from "next/font/google";
import "./globals.css";

// Tipografia do protótipo: Fraunces nos títulos, Inter no corpo
const fraunces = Fraunces({ subsets: ["latin"], style: ["normal", "italic"], variable: "--font-fraunces" });
const inter = Inter({ subsets: ["latin"], variable: "--font-inter" });

export const metadata = {
  title: "Jovem Consciente — Acompanhamento Psicológico",
  description: "Plataforma de acompanhamento psicológico",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html className={`${fraunces.variable} ${inter.variable}`} lang="pt">
      <body>{children}</body>
    </html>
  );
}
