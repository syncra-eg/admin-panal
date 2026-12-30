"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { useMemo, useState, useTransition } from "react";
import { FileText, MoreHorizontal, Plus, Search } from "lucide-react";
import type { Dictionary } from "@/i18n/dictionaries";
import { deleteQuote, invoiceFromQuote, setQuoteStatus } from "@/lib/actions/finance";
import type { Quote } from "@/lib/db/types";
import { date, money, pct } from "@/lib/format";
import { label } from "@/lib/labels";
import { quoteTone } from "@/lib/tones";
import { Badge, Button, Empty } from "@/components/ui/kit";
import { Tabs } from "@/components/ui/filters";
import { Popover } from "@/components/ui/popover";
import { Dialog } from "@/components/ui/dialog";
import { useToast } from "@/components/ui/toast";
import { QuoteFormDialog } from "@/components/finance/quote-form";
import type { FinanceOptions } from "@/components/finance/options";

type Row = { quote: Quote; to: string; toKind: "lead" | "client"; total: number };
type T = { fn: Dictionary["fn"]; enums: Dictionary["enums"] };
const statuses = ["draft", "sent", "accepted", "rejected"] as const;

export function QuotesView({ lang, now, rows, options, t }: { lang: string; now: number; rows: Row[]; options: FinanceOptions; t: T }) {
  const { fn, enums } = t;
  const router = useRouter();
  const params = useSearchParams();
  const toast = useToast();
  const [, start] = useTransition();
  const [tab, setTab] = useState<"all" | Quote["status"]>("all");
  const [q, setQ] = useState("");
  const [form, setForm] = useState<Quote | null | "new">(params.get("new") === "1" ? "new" : null);
  const [confirm, setConfirm] = useState<Quote | null>(null);
  const base = `/${lang}/admin`;

  const list = useMemo(() => {
    const n = q.trim().toLowerCase();
    return rows.filter((r) => (tab === "all" || r.quote.status === tab) && (!n || `${r.quote.number} ${r.to}`.toLowerCase().includes(n)));
  }, [rows, tab, q]);

  const decided = rows.filter((r) => r.quote.status === "accepted" || r.quote.status === "rejected");
  const accepted = rows.filter((r) => r.quote.status === "accepted");
  const kpis = [
    { label: fn.open_value, value: money(rows.filter((r) => r.quote.status === "sent").reduce((s, r) => s + r.total, 0), lang), sub: `${rows.filter((r) => r.quote.status === "sent").length}` },
    { label: fn.acceptedValue, value: money(accepted.reduce((s, r) => s + r.total, 0), lang), sub: `${accepted.length}` },
    { label: fn.acceptRate, value: decided.length ? pct((accepted.length / decided.length) * 100) : "—", sub: `${accepted.length}/${decided.length}` },
    { label: fn.drafts, value: String(rows.filter((r) => r.quote.status === "draft").length), sub: "" },
  ];

  const act = (fnc: () => Promise<unknown>, msg: string) => start(async () => { await fnc(); toast(msg); });

  return (
    <main className="p-6 flex flex-col gap-5 min-w-0">
      <section className="grid grid-cols-2 xl:grid-cols-4 gap-4">
        {kpis.map((k) => (
          <div key={k.label} className="bg-surface border border-border-subtle rounded-md p-4">
            <p className="text-label-sm text-slate-gray">{k.label}</p>
            <p className="font-metric text-metric-md tabular-nums mt-1">{k.value}</p>
            {k.sub && <p className="text-label-sm text-slate-gray font-mono">{k.sub}</p>}
          </div>
        ))}
      </section>
      <div className="flex items-center justify-between gap-3 flex-wrap">
        <div className="flex items-center gap-3 flex-wrap">
          <Tabs value={tab} onChange={setTab} tabs={[{ value: "all", label: fn.all, count: rows.length }, ...statuses.map((s) => ({ value: s, label: label(enums, "q", s), count: rows.filter((r) => r.quote.status === s).length }))]} />
          <div className="relative w-64">
            <Search className="w-4 h-4 text-slate-gray absolute start-3 top-1/2 -translate-y-1/2" />
            <input type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder={fn.searchQuotes} className="w-full ps-9 pe-3 py-1.5 rounded-full border border-border-subtle bg-surface text-body-sm focus:outline-none focus:ring-2 focus:ring-electric-blue" />
          </div>
        </div>
        <Button onClick={() => setForm("new")}><Plus className="w-4 h-4" />{fn.newQuote}</Button>
      </div>

      <div className="bg-surface border border-border-subtle rounded-md overflow-x-auto">
        {list.length === 0 ? <Empty icon={<FileText className="w-6 h-6" />} title={fn.emptyQuotes} text={fn.emptyQuotesText} /> : (
          <table className="w-full text-body-sm">
            <thead className="bg-surface-subtle border-b border-border-subtle"><tr>
              {[fn.number, fn.to, fn.issued, fn.validUntil, fn.status, fn.total, ""].map((h, i) => <th key={i} className={`px-4 py-3 font-label text-label-sm text-slate-gray ${i === 5 ? "text-end" : "text-start"}`}>{h}</th>)}
            </tr></thead>
            <tbody className="divide-y divide-border-subtle">
              {list.map((r) => {
                const expired = r.quote.status === "sent" && new Date(r.quote.validUntil).getTime() < now;
                return (
                  <tr key={r.quote.id} className="hover:bg-surface-subtle cursor-pointer" onClick={() => router.push(`${base}/quotes/${r.quote.id}`)}>
                    <td className="px-4 py-3 font-mono" dir="ltr">{r.quote.number}</td>
                    <td className="px-4 py-3"><span className="font-medium">{r.to}</span><span className="block text-label-sm text-slate-gray">{r.toKind === "client" ? fn.client : fn.lead}</span></td>
                    <td className="px-4 py-3 whitespace-nowrap">{date(r.quote.issueDate, lang)}</td>
                    <td className={`px-4 py-3 whitespace-nowrap ${expired ? "text-danger-text" : ""}`}>{expired ? fn.expired : date(r.quote.validUntil, lang)}</td>
                    <td className="px-4 py-3"><Badge tone={quoteTone[r.quote.status]}>{label(enums, "q", r.quote.status)}</Badge></td>
                    <td className="px-4 py-3 text-end font-mono tabular-nums whitespace-nowrap">{money(r.total, lang)}</td>
                    <td className="px-2 py-3 w-10" onClick={(e) => e.stopPropagation()}>
                      <Popover align="end" trigger={(o) => <button type="button" aria-label={fn.actions} aria-expanded={o} className="w-8 h-8 rounded flex items-center justify-center text-slate-gray hover:bg-surface-subtle"><MoreHorizontal className="w-4 h-4" /></button>}>
                        {(close) => (
                          <div className="py-1 w-52">
                            {[
                              { k: "open", show: true, run: () => router.push(`${base}/quotes/${r.quote.id}`) },
                              { k: "edit", show: true, run: () => setForm(r.quote) },
                              { k: "markSent", show: r.quote.status === "draft", run: () => act(() => setQuoteStatus(r.quote.id, "sent"), fn.statusChanged) },
                              { k: "markAccepted", show: r.quote.status === "sent", run: () => act(() => setQuoteStatus(r.quote.id, "accepted"), fn.statusChanged) },
                              { k: "markRejected", show: r.quote.status === "sent", run: () => act(() => setQuoteStatus(r.quote.id, "rejected"), fn.statusChanged) },
                              { k: "toInvoice", show: r.quote.status !== "rejected", run: () => start(async () => { const res = await invoiceFromQuote(r.quote.id); if (res.ok) { toast(fn.invoiceCreated); router.push(`${base}/invoices/${res.data.id}`); } }) },
                              { k: "delete", show: true, run: () => setConfirm(r.quote) },
                            ].filter((x) => x.show).map((x) => (
                              <button key={x.k} type="button" onClick={() => { close(); x.run(); }} className={`w-full text-start px-3 py-2 text-body-sm hover:bg-surface-subtle ${x.k === "delete" ? "text-danger-text" : ""}`}>{fn[x.k as keyof typeof fn]}</button>
                            ))}
                          </div>
                        )}
                      </Popover>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        )}
      </div>

      <QuoteFormDialog open={form !== null} onClose={() => { setForm(null); if (params.get("new")) router.replace(`${base}/quotes`); }} quote={form === "new" ? null : form} options={options} lang={lang} fn={fn}
        defaults={{ leadId: params.get("lead") ?? undefined, clientId: params.get("client") ?? undefined }} onSaved={(id) => { if (form === "new") router.push(`${base}/quotes/${id}`); }} />
      <Dialog open={!!confirm} onClose={() => setConfirm(null)} size="sm" title={fn.delete} closeLabel={fn.cancel}
        footer={<><Button variant="secondary" onClick={() => setConfirm(null)}>{fn.cancel}</Button><Button variant="danger" onClick={() => { const id = confirm!.id; setConfirm(null); act(() => deleteQuote(id), fn.deleted); }}>{fn.delete}</Button></>}>
        <p className="text-body-sm text-slate-gray">{fn.confirmDeleteQuote}</p>
      </Dialog>
    </main>
  );
}
