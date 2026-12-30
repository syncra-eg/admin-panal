"use client";

import Link from "next/link";
import { useMemo, useState, useTransition } from "react";
import { AlertTriangle, Pause, Play, Search, Workflow, Wrench } from "lucide-react";
import type { Dictionary } from "@/i18n/dictionaries";
import { setAutomationStatus } from "@/lib/actions/clients";
import type { Project } from "@/lib/db/types";
import { num } from "@/lib/format";
import { label } from "@/lib/labels";
import { flowTone } from "@/lib/tones";
import { Badge, Empty } from "@/components/ui/kit";
import { Tabs } from "@/components/ui/filters";
import { useToast } from "@/components/ui/toast";

type Flow = Project["automations"][number];
type Row = Flow & { projectId: string; project: string; client: string };

export function AutomationsView({ lang, rows, t }: { lang: string; rows: Row[]; t: { au: Dictionary["au"]; enums: Dictionary["enums"] } }) {
  const { au, enums } = t;
  const toast = useToast();
  const [, start] = useTransition();
  const [tab, setTab] = useState<"all" | Flow["status"]>("all");
  const [q, setQ] = useState("");
  const list = useMemo(() => {
    const n = q.trim().toLowerCase();
    return rows.filter((r) => (tab === "all" || r.status === tab) && (!n || `${r.name} ${r.client} ${r.project}`.toLowerCase().includes(n)));
  }, [rows, tab, q]);
  const set = (r: Row, status: "active" | "paused") => start(async () => { await setAutomationStatus(r.projectId, r.name, status); toast(au.updated); });
  const kpis = [
    { label: au.total, value: num(rows.length) },
    { label: au.active, value: num(rows.filter((r) => r.status === "active").length), cls: "text-success-text" },
    { label: au.errors, value: num(rows.filter((r) => r.status === "error").length), cls: rows.some((r) => r.status === "error") ? "text-danger-text" : "" },
    { label: au.runs, value: num(rows.reduce((s, r) => s + r.runs, 0)) },
  ];
  const btn = "w-8 h-8 rounded flex items-center justify-center text-slate-gray hover:bg-surface-subtle";

  return (
    <main className="p-6 flex flex-col gap-5 min-w-0">
      <section className="grid grid-cols-2 xl:grid-cols-4 gap-4">
        {kpis.map((k) => <div key={k.label} className="bg-surface border border-border-subtle rounded-md p-4"><p className="text-label-sm text-slate-gray">{k.label}</p><p className={`font-metric text-metric-md tabular-nums mt-1 ${k.cls ?? ""}`}>{k.value}</p></div>)}
      </section>
      <div className="flex items-center gap-3 flex-wrap">
        <Tabs value={tab} onChange={setTab} tabs={[{ value: "all", label: au.total, count: rows.length }, ...(["active", "paused", "error"] as const).map((s) => ({ value: s, label: label(enums, "flow", s), count: rows.filter((r) => r.status === s).length }))]} />
        <div className="relative w-64">
          <Search className="w-4 h-4 text-slate-gray absolute start-3 top-1/2 -translate-y-1/2" />
          <input type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder={au.search} className="w-full ps-9 pe-3 py-1.5 rounded-full border border-border-subtle bg-surface text-body-sm focus:outline-none focus:ring-2 focus:ring-electric-blue" />
        </div>
      </div>
      <div className="bg-surface border border-border-subtle rounded-md overflow-x-auto">
        {list.length === 0 ? <Empty icon={<Workflow className="w-6 h-6" />} title={au.empty} /> : (
          <table className="w-full text-body-sm">
            <thead className="bg-surface-subtle border-b border-border-subtle"><tr>
              {[au.flow, au.client, au.project, au.status, au.runsCol, ""].map((h, i) => <th key={i} className={`px-4 py-3 font-label text-label-sm text-slate-gray ${i === 4 ? "text-end" : "text-start"}`}>{h}</th>)}
            </tr></thead>
            <tbody className="divide-y divide-border-subtle">
              {list.map((r) => (
                <tr key={`${r.projectId}-${r.name}`} className={r.status === "error" ? "bg-danger-container/30" : ""}>
                  <td className="px-4 py-3"><span className="inline-flex items-center gap-2 font-mono" dir="ltr">{r.status === "error" ? <AlertTriangle className="w-4 h-4 text-danger" /> : <Workflow className="w-4 h-4 text-royal-violet" />}{r.name}</span></td>
                  <td className="px-4 py-3">{r.client}</td>
                  <td className="px-4 py-3"><Link href={`/${lang}/admin/projects/${r.projectId}`} className="text-electric-blue-text hover:underline">{r.project}</Link></td>
                  <td className="px-4 py-3"><Badge tone={flowTone[r.status]}>{label(enums, "flow", r.status)}</Badge></td>
                  <td className="px-4 py-3 text-end font-mono tabular-nums">{num(r.runs)}</td>
                  <td className="px-2 py-3 w-24">
                    <span className="flex justify-end gap-1">
                      {r.status === "error" && <button type="button" title={au.retry} aria-label={au.retry} onClick={() => set(r, "active")} className={btn}><Wrench className="w-4 h-4" /></button>}
                      {r.status === "active" && <button type="button" title={au.pause} aria-label={au.pause} onClick={() => set(r, "paused")} className={btn}><Pause className="w-4 h-4" /></button>}
                      {r.status === "paused" && <button type="button" title={au.resume} aria-label={au.resume} onClick={() => set(r, "active")} className={btn}><Play className="w-4 h-4" /></button>}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
      <p className="text-label-sm text-slate-gray">{au.hint}</p>
    </main>
  );
}
