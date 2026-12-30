import { lang } from "next/root-params";
import { notFound } from "next/navigation";
import { isLocale, type Locale } from "./config";
import type en from "./dictionaries/en.json";

export type Dictionary = typeof en;

const dictionaries: Record<Locale, () => Promise<Dictionary>> = {
  en: () => import("./dictionaries/en.json").then((m) => m.default),
  ar: () => import("./dictionaries/ar.json").then((m) => m.default),
};

/** Dictionary for the current [lang] route segment. Server Components only. */
export async function getDictionary(): Promise<Dictionary> {
  const locale = await lang();
  if (!isLocale(locale)) notFound();
  return dictionaries[locale]();
}
