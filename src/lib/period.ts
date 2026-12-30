/** Reporting periods used by the dashboard and reports (?period=...). */
export const periods = ["today", "7d", "30d", "month", "lastMonth", "90d", "year"] as const;
export type Period = (typeof periods)[number];
export const defaultPeriod: Period = "month";

export const periodLabelKey = {
  today: "periodToday", "7d": "period7d", "30d": "period30d", month: "periodMonth",
  lastMonth: "periodLastMonth", "90d": "periodQuarter", year: "periodYear",
} as const;

export const isPeriod = (v: unknown): v is Period => periods.includes(v as Period);

const startOfDay = (d: Date) => new Date(d.getFullYear(), d.getMonth(), d.getDate());

/** The period's range and the same-length range just before it (for "vs previous" deltas). */
export function range(period: Period, now = new Date()) {
  const today = startOfDay(now);
  const day = 86_400_000;
  let from: Date;
  let to = new Date(today.getTime() + day);
  switch (period) {
    case "today": from = today; break;
    case "7d": from = new Date(to.getTime() - 7 * day); break;
    case "30d": from = new Date(to.getTime() - 30 * day); break;
    case "90d": from = new Date(to.getTime() - 90 * day); break;
    case "month": from = new Date(now.getFullYear(), now.getMonth(), 1); break;
    case "lastMonth":
      from = new Date(now.getFullYear(), now.getMonth() - 1, 1);
      to = new Date(now.getFullYear(), now.getMonth(), 1);
      break;
    case "year": from = new Date(now.getFullYear(), 0, 1); break;
  }
  const len = to.getTime() - from.getTime();
  return { from: from.getTime(), to: to.getTime(), prevFrom: from.getTime() - len, prevTo: from.getTime() };
}

export const within = (iso: string | null | undefined, from: number, to: number) => {
  if (!iso) return false;
  const t = new Date(iso).getTime();
  return t >= from && t < to;
};
