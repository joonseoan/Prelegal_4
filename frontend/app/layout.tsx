import type { Metadata } from "next";
import { Libre_Franklin, Spectral } from "next/font/google";

import { AuthProvider } from "@/lib/auth";
import "./globals.css";

// Libre Franklin (a civic gothic) runs the application UI; Spectral (a book
// serif) is used only for the rendered agreement and the marketing statement,
// so the change of voice signals "you are now looking at the legal text".
const franklin = Libre_Franklin({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  display: "swap",
  variable: "--font-franklin",
});

const spectral = Spectral({
  subsets: ["latin"],
  weight: ["400", "500", "600"],
  style: ["normal", "italic"],
  display: "swap",
  variable: "--font-spectral",
});

export const metadata: Metadata = {
  title: "Prelegal",
  description:
    "Draft common business agreements from vetted Common Paper templates, then hand a clean first draft to your lawyer.",
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" className={`${franklin.variable} ${spectral.variable}`}>
      <body>
        <AuthProvider>{children}</AuthProvider>
      </body>
    </html>
  );
}
