"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { useMemo, useState, useTransition } from "react";
import { Download, MoreHorizontal, Plus, Receipt, Search } from "lucide-react";
import type { Dictionary } from "@/i18n/dictionaries";
import { fill } from "@/i18n/config";
import { deleteInvoice, sendInvoice } from "@/lib/actions/finance";
import type { Invoice, InvoiceStatus } from "@/lib/db/types";
import { date, money } from "@/lib/format";
import { label } from "@/lib/labels";
import { invoiceTone } from "@/lib/tones";
import { Badge, Button, Empty } from "@/components/ui/kit";
import { Tabs, downloadCsv } from "@/components/ui/filters";
import { Popover } from "@/components/ui/popover";
import { Dialog } from "@/components/ui/dialog";
import { useToast } from "@/components/ui/toast";
import { InvoiceFormDialog } from "@/components/finance/invoice-form";
import { PaymentDialog, type PayTarget } from "@/components/finance/payment-dialog";
import type { FinanceOptions } from "@/components/finance/options";

type Row = { invoice: Invoice; total: number; paid: number; status: InvoiceStatus; client: string; project: string };
type T = { fn: Dictionary["fn"]; enums: Dictionary["enums"] };
const statuses: InvoiceStatus[] = ["draft", "sent", "partial", "overdue", "paid"];

export function InvoicesView({ lang, now, rows, collectedMonth, options, t }: { lang: string; now: number; rows: Row[]; collectedMonth: number; options: FinanceOptions; t: T }) {
  const { fn, enums } = t;
  const router = useRouter();
  const params = useSearchParams();
  const toast = useToast();
  const [, start] = useTransition();
  const [tab, setTab] = useState<"all" | InvoiceStatus>("all");
  const [q, setQ] = useState("");
  const [form, setForm] = useState<Invoice | null | "new">(params.get("new") === "1" ? "new" : null);
  const [pay, setPay] = useState<PayTarget>(null);
  const [confirm, setConfirm] = useState<Invoice | null>(null);
  const base = `/${lang}/admin`;

  const list = useMemo(() => {
    const n = q.trim().toLowerCase();
    return rows.filter((r) => (tab === "all" || r.status === tab) && (!n || `${r.invoice.number} ${r.client} ${r.project}`.toLowerCase().includes(n)));
  }, [rows, tab, q]);

  const open = rows.filter((r) => r.status === "sent" || r.status === "partial" || r.status === "overdue");
  const overdue = rows.filter((r) => r.status === "overdue");
  const kpis = [
    { label: fn.collectedMonth, value: money(collectedMonth, lang), cls: "text-success-text" },
    { label: fn.outstanding, value: money(open.reduce((s, r) => s + r.total - r.paid, 0), lang), sub: fill(fn.invoicesCount, { count: open.length }) },
    { label: fn.overdue, value: money(overdue.reduce((s, r) => s + r.total - r.paid, 0), lang), sub: fill(fn.invoicesCount, { count: overdue.length }), cls: overdue.length ? "text-danger-text" : "" },
    { label: fn.drafts, value: String(rows.filter((r) => r.status === "draft").length) },
  ];

  const exportCsv = () => downloadCsv(`invoices-${new Date(now).toISOString().slice(0, 10)}.csv`, [
    [fn.number, fn.client, fn.project, fn.issued, fn.due, fn.status, fn.total, fn.paid, fn.balance],
    ...list.map((r) => [r.invoice.number, r.client, r.project, r.invoice.issueDate.slice(0, 10), r.invoice.dueDate.slice(0, 10), label(enums, "inv", r.status), r.total, r.paid, r.total - r.paid]),
  ]);

  return (
    <main className="p-6 flex flex-col gap-5 min-w-0">
      <section className="grid grid-cols-2 xl:grid-cols-4 gap-4">
        {kpis.map((k) => (
          <div key={k.label} className="bg-surface border border-border-subtle rounded-md p-4">
            <p className="text-label-sm text-slate-gray">{k.label}</p>
            <p className={`font-metric text-metric-md tabular-nums mt-1 ${k.cls ?? ""}`}>{k.value}</p>
            {k.sub && <p className="text-label-sm text-slate-gray">{k.sub}</p>}
          </div>
        ))}
      </section>
      <div className="flex items-center justify-between gap-3 flex-wrap">
        <div className="flex items-center gap-3 flex-wrap">
          <Tabs value={tab} onChange={setTab} tabs={[{ value: "all", label: fn.all, count: rows.length }, ...statuses.map((s) => ({ value: s, label: label(enums, "inv", s), count: rows.filter((r) => r.status === s).length }))]} />
          <div className="relative w-60">
            <Search className="w-4 h-4 text-slate-gray absolute start-3 top-1/2 -translate-y-1/2" />
            <input type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder={fn.searchInvoices} className="w-full ps-9 pe-3 py-1.5 rounded-full border border-border-subtle bg-surface text-body-sm focus:outline-none focus:ring-2 focus:ring-electric-blue" />
          </div>
        </div>
        <div className="flex items-center gap-2">
          <Button variant="secondary" onClick={exportCsv}><Download className="w-4 h-4 text-slate-gray" />{fn.export}</Button>
          <Button onClick={() => setForm("new")}><Plus className="w-4 h-4" />{fn.newInvoice}</Button>
        </div>
      </div>

      <div className="bg-surface border border-border-subtle rounded-md overflow-x-auto">
        {list.length === 0 ? <Empty icon={<Receipt className="w-6 h-6" />} title={fn.emptyInvoices} /> : (
          <table className="w-full text-body-sm">
            <thead className="bg-surface-subtle border-b border-border-subtle"><tr>
              {[fn.number, fn.client, fn.issued, fn.due, fn.status, fn.total, fn.balance, ""].map((h, i) => <th key={i} className={`px-4 py-3 font-label text-label-sm text-slate-gray ${i === 5 || i === 6 ? "text-end" : "text-start"}`}>{h}</th>)}
            </tr></thead>
            <tbody className="divide-y divide-border-subtle">
              {list.map((r) => (
                <tr key={r.invoice.id} className="hover:bg-surface-subtle cursor-pointer" onClick={() => router.push(`${base}/invoices/${r.invoice.id}`)}>
                  <td className="px-4 py-3 font-mono" dir="ltr">{r.invoice.number}</td>
                  <td className="px-4 py-3"><span className="font-medium">{r.client}</span>{r.project && <span className="block text-label-sm text-slate-gray">{r.project}</span>}</td>
                  <td className="px-4 py-3 whitespace-nowrap">{date(r.invoice.issueDate, lang)}</td>
                  <td className={`px-4 py-3 whitespace-nowrap ${r.status === "overdue" ? "text-danger-text font-medium" : ""}`}>{date(r.invoice.dueDate, lang)}</td>
                  <td className="px-4 py-3"><Badge tone={invoiceTone[r.status]}>{label(enums, "inv", r.status)}</Badge></td>
                  <td className="px-4 py-3 text-end font-mono tabular-nums whitespace-nowrap">{money(r.total, lang)}</td>
                  <td className="px-4 py-3 text-end font-mono tabular-nums whitespace-nowrap">{r.total - r.paid > 0 ? money(r.total - r.paid, lang) : "—"}</td>
                  <td className="px-2 py-3 w-10" onClick={(e) => e.stopPropagation()}>
                    <Popover align="end" trigger={(o) => <button type="button" aria-label={fn.actions} aria-expanded={o} className="w-8 h-8 rounded flex items-center justify-center text-slate-gray hover:bg-surface-subtle"><MoreHorizontal className="w-4 h-4" /></button>}>
                      {(close) => (
                        <div className="py-1 w-48">
                          {[
                            { k: "open", show: true, run: () => router.push(`${base}/invoices/${r.invoice.id}`) },
                            { k: "recordPayment", show: r.status !== "paid", run: () => setPay({ id: r.invoice.id, number: r.invoice.number, balance: r.total - r.paid }) },
                            { k: "sendInvoice", show: r.status === "draft", run: () => start(async () => { await sendInvoice(r.invoice.id); toast(fn.invoiceSent); }) },
                            { k: "edit", show: true, run: () => setForm(r.invoice) },
                            { k: "delete", show: r.paid === 0, run: () => setConfirm(r.invoice) },
                          ].filter((x) => x.show).map((x) => (
                            <button key={x.k} type="button" onClick={() => { close(); x.run(); }} className={`w-full text-start px-3 py-2 text-body-sm hover:bg-surface-subtle ${x.k === "delete" ? "text-danger-text" : ""}`}>{fn[x.k as keyof typeof fn]}</button>
                          ))}
                        </div>
                      )}
                    </Popover>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      <InvoiceFormDialog open={form !== null} onClose={() => { setForm(null); if (params.get("new")) router.replace(`${base}/invoices`); }} invoice={form === "new" ? null : form} options={options} lang={lang} fn={fn}
        defaults={{ clientId: params.get("client") ?? undefined, projectId: params.get("project") ?? undefined }} onSaved={(id) => { if (form === "new") router.push(`${base}/invoices/${id}`); }} />
      <PaymentDialog target={pay} onClose={() => setPay(null)} lang={lang} fn={fn} enums={enums} />
      <Dialog open={!!confirm} onClose={() => setConfirm(null)} size="sm" title={fn.delete} closeLabel={fn.cancel}
        footer={<><Button variant="secondary" onClick={() => setConfirm(null)}>{fn.cancel}</Button><Button variant="danger" onClick={() => { const id = confirm!.id; setConfirm(null); start(async () => { const r = await deleteInvoice(id); toast(r.ok ? fn.deleted : fn.hasPayments, r.ok ? undefined : "error"); }); }}>{fn.delete}</Button></>}>
        <p className="text-body-sm text-slate-gray">{fn.confirmDeleteInvoice}</p>
      </Dialog>
    </main>
  );
}
