import type { Dictionary } from "@/i18n/dictionaries";
import { fill } from "@/i18n/config";
import { money } from "./format";
import type { Activity } from "./db/types";

type E = Dictionary["enums"];

/** Translated labels for stored codes ("google_maps" -> "Google Maps" / "خرائط Google"). */
export const label = (t: E, group: "stage" | "source" | "act" | "proj" | "task" | "prio" | "inv" | "q" | "pay" | "client" | "flow", code: string) =>
  (t as Record<string, string>)[`${group}_${code}`] ?? code;

/** One line describing an activity, in the current language. */
export function activityText(a: Activity, t: E, lang: string) {
  const m = a.meta;
  if (!m?.event) return a.text;
  const vars = {
    source: m.source ? label(t, "source", m.source) : "",
    stage: m.stage ? label(t, "stage", m.stage) : "",
    amount: m.amount ? money(m.amount, lang) : "",
    name: m.name ?? "",
    count: m.count ?? "",
  };
  return fill((t as Record<string, string>)[`ev_${m.event}`] ?? a.text, vars);
}
