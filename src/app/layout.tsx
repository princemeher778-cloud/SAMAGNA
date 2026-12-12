import type { Metadata } from "next";
import { Fraunces, Geist_Mono, Plus_Jakarta_Sans } from "next/font/google";
import { AuthPreviewProvider } from "@/components/auth/AuthPreviewProvider";
import "./globals.css";

const jakartaSans = Plus_Jakarta_Sans({
  variable: "--font-jakarta",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
});

const fraunces = Fraunces({
  variable: "--font-fraunces",
  subsets: ["latin"],
  weight: ["500", "600", "700"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "SAMAGNA | Forest Produce Stewardship & Transparent Supply Chain",
  description:
    "SAMAGNA connects forest-dwelling communities, ethical processing operations, AI-assisted quality audits, public provenance transparency, and direct marketplace access.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      className={`${jakartaSans.variable} ${fraunces.variable} ${geistMono.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col bg-cream-50 text-earth-900 selection:bg-leaf-200 selection:text-forest-950">
        <AuthPreviewProvider>{children}</AuthPreviewProvider>
      </body>
    </html>
  );
}
