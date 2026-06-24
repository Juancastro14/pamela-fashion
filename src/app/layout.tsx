import type { Metadata } from "next";
import { Inter, Playfair_Display } from "next/font/google";
import { Toaster } from "sonner";
import "./globals.css";

const inter = Inter({
  variable: "--font-sans",
  subsets: ["latin"],
});

const playfair = Playfair_Display({
  variable: "--font-serif",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: {
    default: "Pamela Fashion · Moda para mujer en RD",
    template: "%s | Pamela Fashion",
  },
  description:
    "Vestidos, blusas y más para la mujer dominicana. Ordena online y te contactamos para coordinar la entrega.",
  openGraph: {
    title: "Pamela Fashion",
    description: "Moda para mujer en República Dominicana",
    type: "website",
    locale: "es_DO",
  },
  twitter: {
    card: "summary_large_image",
    title: "Pamela Fashion",
    description: "Moda para mujer en República Dominicana",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="es" className={`${inter.variable} ${playfair.variable}`}>
      <body className="min-h-screen bg-background text-foreground antialiased">
        {children}
        <Toaster position="top-right" richColors />
      </body>
    </html>
  );
}
