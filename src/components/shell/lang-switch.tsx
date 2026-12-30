"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Languages } from "lucide-react";
import { localeCookie } from "@/i18n/config";

/** Switches between /en/... and /ar/... and remembers the choice in a cookie. */
export function LangSwitch({ lang, label = "Switch language" }: { lang: string; label?: string }) {
  const pathname = usePathname();
  const next = lang === "ar" ? "en" : "ar";
  const href = pathname.replace(/^\/(en|ar)(?=\/|$)/, `/${next}`);

  return (
    <Link
      href={href}
      aria-label={label}
      onClick={() => {
        document.cookie = `${localeCookie}=${next}; path=/; max-age=31536000; samesite=lax`;
      }}
      className="inline-flex items-center gap-2 h-10 px-3 rounded border border-border-subtle bg-surface hover:bg-surface-subtle font-label text-label-lg text-midnight-navy transition-colors duration-[120ms]"
    >
      <Languages className="w-4 h-4 text-slate-gray" strokeWidth={2} aria-hidden="true" />
      <span lang={next}>{next === "ar" ? "العربية" : "English"}</span>
    </Link>
  );
}
