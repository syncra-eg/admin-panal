/** Number, money and date formatting for both languages. Digits stay Latin (0-9) in Arabic too. */
type Lang = string;
const tag = (lang: Lang) => (lang === "ar" ? "ar-EG-u-nu-latn" : "en-GB");
/** Same clock on the server and in the browser (avoids hydration mismatches), and the team works on Cairo time. */
export const TIME_ZONE = "Africa/Cairo";

export const num = (n: number, digits = 0) =>
  n.toLocaleString("en-US", { minimumFractionDigits: digits, maximumFractionDigits: digits });

/** "EGP 12,000" in English, "12,000 ج.م" in Arabic */
export const money = (n: number, lang: Lang) => (lang === "ar" ? `${num(n)} ج.م` : `EGP ${num(n)}`);

export const pct = (n: number, digits = 0) => `${num(n, digits)}%`;

export const date = (iso: string | null | undefined, lang: Lang, opts: Intl.DateTimeFormatOptions = { day: "numeric", month: "short" }) =>
  iso ? new Intl.DateTimeFormat(tag(lang), { timeZone: TIME_ZONE, ...opts }).format(new Date(iso)) : "";

export const dateLong = (iso: string | null | undefined, lang: Lang) =>
  date(iso, lang, { day: "numeric", month: "short", year: "numeric" });

export const time = (iso: string, lang: Lang) =>
  new Intl.DateTimeFormat(tag(lang), { timeZone: TIME_ZONE, hour: "numeric", minute: "2-digit" }).format(new Date(iso));

/** "3 days ago", "in 2 days", "today" */
export function relative(iso: string, lang: Lang, now = Date.now()) {
  const rtf = new Intl.RelativeTimeFormat(tag(lang), { numeric: "auto" });
  const diff = new Date(iso).getTime() - now;
  const mins = Math.round(diff / 60_000);
  if (Math.abs(mins) < 60) return rtf.format(mins, "minute");
  const hours = Math.round(diff / 3_600_000);
  if (Math.abs(hours) < 24) return rtf.format(hours, "hour");
  const days = Math.round(diff / 86_400_000);
  if (Math.abs(days) < 30) return rtf.format(days, "day");
  return rtf.format(Math.round(days / 30), "month");
}

/** yyyy-mm-dd for <input type="date"> */
export const toInputDate = (iso: string | null | undefined) => (iso ? iso.slice(0, 10) : "");
