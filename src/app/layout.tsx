import type { Metadata } from "next";
import {
  DM_Serif_Display,
  Geist_Mono,
  Inter,
  Manrope,
  Noto_Sans_Devanagari,
  Noto_Sans_Oriya,
} from "next/font/google";
import { AuthPreviewProvider } from "@/components/auth/AuthPreviewProvider";
import { InterfacePreferencesProvider } from "@/components/preferences/InterfacePreferencesProvider";
import "./globals.css";

const dmSerifDisplay = DM_Serif_Display({
  variable: "--font-serif",
  subsets: ["latin"],
  weight: ["400"],
});

const manrope = Manrope({
  variable: "--font-heading",
  subsets: ["latin"],
  weight: ["500", "600", "700", "800"],
});

const inter = Inter({
  variable: "--font-sans-body",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
});

const notoOriya = Noto_Sans_Oriya({
  variable: "--font-odia",
  subsets: ["oriya"],
  weight: ["400", "600", "700"],
});

const notoDevanagari = Noto_Sans_Devanagari({
  variable: "--font-devanagari",
  subsets: ["devanagari"],
  weight: ["400", "600", "700"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "SAMAGNA | Connecting Forest Communities to Better Markets",
  description:
    "SAMAGNA helps forest communities record their produce, check quality, track products, and connect directly with buyers.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      className={`${dmSerifDisplay.variable} ${manrope.variable} ${inter.variable} ${notoOriya.variable} ${notoDevanagari.variable} ${geistMono.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col bg-ivory-50 text-forest-950 selection:bg-sage-200 selection:text-forest-950">
        <AuthPreviewProvider>
          <InterfacePreferencesProvider>{children}</InterfacePreferencesProvider>
        </AuthPreviewProvider>
      </body>
    </html>
  );
}
