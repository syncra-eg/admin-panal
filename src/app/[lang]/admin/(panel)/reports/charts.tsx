"use client";

import { useState } from "react";
import { Download } from "lucide-react";
import { money } from "@/lib/format";
import { Button } from "@/components/ui/kit";
import { downloadCsv } from "@/components/ui/filters";

export function ExportButton({ rows, name, label }: { rows: (string | number)[][]; name: string; label: string }) {
  return <Button variant="secondary" onClick={() => downloadCsv(name, rows)}><Download className="w-4 h-4 text-slate-gray" />{label}</Button>;
}

type Month = { label: string; invoiced: number; collected: number };
type T = { sub: string; invoiced: string; collected: string; month: string; showTable: string; showChart: string };

/** Two series, one axis. Electric Blue + Sky Cyan pass the CVD check; values are shown on hover and in the table view. */
export function MoneyChart({ months, lang, t }: { months: Month[]; lang: string; t: T }) {
  const [table, setTable] = useState(false);
  const [hover, setHover] = useState<number | null>(null);
  const max = Math.max(1, ...months.flatMap((m) => [m.invoiced, m.collected]));
  const series = [
    { key: "invoiced" as const, name: t.invoiced, color: "bg-electric-blue" },
    { key: "collected" as const, name: t.collected, color: "bg-sky-cyan" },
  ];
  return (
    <div>
      <div className="flex items-center justify-between -mt-1 mb-4">
        <p className="text-label-sm text-slate-gray">{t.sub}</p>
        <div className="flex items-center gap-4">
          <ul className="flex items-center gap-3 text-label-sm">
            {series.map((s) => <li key={s.key} className="inline-flex items-center gap-1.5"><span className={`w-2.5 h-2.5 rounded-sm ${s.color}`} />{s.name}</li>)}
          </ul>
          <button type="button" onClick={() => setTable((v) => !v)} className="text-label-sm text-electric-blue-text hover:underline">{table ? t.showChart : t.showTable}</button>
        </div>
      </div>
      {table ? (
        <table className="w-full text-body-sm">
          <thead><tr className="border-b border-border-subtle text-slate-gray"><th className="py-2 text-start font-label">{t.month}</th><th className="py-2 text-end font-label">{t.invoiced}</th><th className="py-2 text-end font-label">{t.collected}</th></tr></thead>
          <tbody>{months.map((m) => <tr key={m.label} className="border-b border-border-subtle"><td className="py-2">{m.label}</td><td className="py-2 text-end font-mono tabular-nums">{money(m.invoiced, lang)}</td><td className="py-2 text-end font-mono tabular-nums">{money(m.collected, lang)}</td></tr>)}</tbody>
        </table>
      ) : (
        <div className="relative">
          <div className="absolute inset-x-0 top-0 bottom-6 flex flex-col justify-between pointer-events-none">
            {[0, 1, 2, 3].map((i) => <span key={i} className="border-t border-border-subtle" />)}
          </div>
          <div className="relative grid grid-cols-6 gap-3 h-56">
            {months.map((m, i) => (
              <div key={m.label} className="flex flex-col items-center gap-2 relative" onMouseEnter={() => setHover(i)} onMouseLeave={() => setHover(null)}>
                <div className="flex-1 w-full flex items-end justify-center gap-[2px]">
                  {series.map((s) => <span key={s.key} className={`w-5 rounded-t-[4px] ${s.color} ${hover !== null && hover !== i ? "opacity-40" : ""} transition-opacity`} style={{ height: `${(m[s.key] / max) * 100}%`, minHeight: m[s.key] ? 2 : 0 }} />)}
                </div>
                <span className="text-label-sm text-slate-gray h-4">{m.label}</span>
                {hover === i && (
                  <div className="absolute bottom-full mb-1 z-10 bg-midnight-navy text-white rounded px-3 py-2 text-label-sm whitespace-nowrap shadow-lg">
                    <p className="font-semibold mb-1">{m.label}</p>
                    {series.map((s) => <p key={s.key} className="flex items-center gap-1.5"><span className={`w-2 h-2 rounded-sm ${s.color}`} />{s.name}: <span className="font-mono">{money(m[s.key], lang)}</span></p>)}
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
