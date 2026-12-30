import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Alexandria, IBM_Plex_Sans_Arabic, Inter, Space_Grotesk } from "next/font/google";
import { dirOf, isLocale, locales } from "@/i18n/config";
import "../globals.css";

const inter = Inter({ subsets: ["latin"], variable: "--font-inter", display: "swap" });
const spaceGrotesk = Space_Grotesk({ subsets: ["latin"], weight: ["500", "600", "700"], variable: "--font-space-grotesk", display: "swap" });
const alexandria = Alexandria({ subsets: ["arabic", "latin"], weight: ["600", "700", "800"], variable: "--font-alexandria", display: "swap" });
const plexArabic = IBM_Plex_Sans_Arabic({ subsets: ["arabic", "latin"], weight: ["400", "500", "600", "700"], variable: "--font-plex-arabic", display: "swap" });

export const metadata: Metadata = {
  title: { default: "Syncra Admin", template: "%s · Syncra Admin" },
  icons: { icon: "/brand/icon-64.png" },
};

export function generateStaticParams() {
  return locales.map((lang) => ({ lang }));
}

export default async function RootLayout({ children, params }: LayoutProps<"/[lang]">) {
  const { lang } = await params;
  if (!isLocale(lang)) notFound();

  return (
    <html
      lang={lang}
      dir={dirOf(lang)}
      className={`${inter.variable} ${spaceGrotesk.variable} ${alexandria.variable} ${plexArabic.variable}`}
    >
      <body className="bg-page-bg text-midnight-navy font-body antialiased">{children}</body>
    </html>
  );
}
