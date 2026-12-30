"use client";

import Link from "next/link";
import { useMemo, useState, useTransition } from "react";
import { Download, Search, Wallet, X } from "lucide-react";
import type { Dictionary } from "@/i18n/dictionaries";
import { deletePayment, restorePayment } from "@/lib/actions/finance";
import { paymentMethods, type Payment } from "@/lib/db/types";
import { dateLong, money, pct } from "@/lib/format";
import { label } from "@/lib/labels";
import { Button, Empty } from "@/components/ui/kit";
import { MultiFilter, downloadCsv } from "@/components/ui/filters";
import { useToast } from "@/components/ui/toast";

type Row = { payment: Payment; invoiceNumber: string; client: string };

export function PaymentsView({ lang, now, rows, t }: { lang: string; now: number; rows: Row[]; t: { fn: Dictionary["fn"]; enums: Dictionary["enums"] } }) {
  const { fn, enums } = t;
  const toast = useToast();
  const [, start] = useTransition();
  const [q, setQ] = useState("");
  const [methods, setMethods] = useState<string[]>([]);
  const base = `/${lang}/admin`;

  const list = useMemo(() => {
    const n = q.trim().toLowerCase();
    return rows.filter((r) => (!methods.length || methods.includes(r.payment.method)) && (!n || `${r.client} ${r.invoiceNumber} ${r.payment.reference}`.toLowerCase().includes(n)));
  }, [rows, q, methods]);
  const sum = list.reduce((s, r) => s + r.payment.amount, 0);
  const byMethod = paymentMethods.map((m) => ({ m, v: list.filter((r) => r.payment.method === m).reduce((s, r) => s + r.payment.amount, 0) }));

  const remove = (p: Payment) => start(async () => {
    const r = await deletePayment(p.id);
    const removed = r.data.removed;
    if (removed) toast(fn.paymentDeleted, "success", { label: fn.undo, run: () => start(async () => { await restorePayment(removed); }) });
  });

  return (
    <main className="p-6 flex flex-col gap-5 min-w-0">
      <section className="grid grid-cols-12 gap-4">
        <div className="col-span-12 lg:col-span-4 bg-surface border border-border-subtle rounded-md p-4">
          <p className="text-label-sm text-slate-gray">{fn.totalCollected}</p>
          <p className="font-metric text-metric-lg tabular-nums text-success-text mt-1">{money(sum, lang)}</p>
          <p className="text-label-sm text-slate-gray">{list.length} · {fn.payments}</p>
        </div>
        <div className="col-span-12 lg:col-span-8 bg-surface border border-border-subtle rounded-md p-4">
          <p className="text-label-sm text-slate-gray mb-3">{fn.byMethod}</p>
          <ul className="grid grid-cols-2 md:grid-cols-4 gap-4">
            {byMethod.map(({ m, v }) => (
              <li key={m}>
                <p className="text-body-sm">{label(enums, "pay", m)}</p>
                <p className="font-mono tabular-nums text-body-md">{money(v, lang)}</p>
                <div className="h-1.5 mt-1.5 rounded-full bg-surface-subtle overflow-hidden"><div className="h-full bg-electric-blue rounded-full" style={{ width: `${sum ? (v / sum) * 100 : 0}%` }} /></div>
                <p className="text-label-sm text-slate-gray mt-0.5">{sum ? pct((v / sum) * 100) : "—"}</p>
              </li>
            ))}
          </ul>
        </div>
      </section>
      <div className="flex items-center justify-between gap-3 flex-wrap">
        <div className="flex items-center gap-3">
          <div className="relative w-72">
            <Search className="w-4 h-4 text-slate-gray absolute start-3 top-1/2 -translate-y-1/2" />
            <input type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder={fn.searchPayments} className="w-full ps-9 pe-3 py-1.5 rounded-full border border-border-subtle bg-surface text-body-sm focus:outline-none focus:ring-2 focus:ring-electric-blue" />
          </div>
          <MultiFilter label={fn.method} value={methods} onChange={setMethods} options={paymentMethods.map((m) => ({ value: m, label: label(enums, "pay", m) }))} />
        </div>
        <Button variant="secondary" onClick={() => downloadCsv(`payments-${new Date(now).toISOString().slice(0, 10)}.csv`, [[fn.date, fn.client, fn.invoice, fn.method, fn.reference, fn.amount], ...list.map((r) => [r.payment.date.slice(0, 10), r.client, r.invoiceNumber, label(enums, "pay", r.payment.method), r.payment.reference, r.payment.amount])])}>
          <Download className="w-4 h-4 text-slate-gray" />{fn.export}
        </Button>
      </div>
      <div className="bg-surface border border-border-subtle rounded-md overflow-x-auto">
        {list.length === 0 ? <Empty icon={<Wallet className="w-6 h-6" />} title={fn.emptyPayments} /> : (
          <table className="w-full text-body-sm">
            <thead className="bg-surface-subtle border-b border-border-subtle"><tr>
              {[fn.date, fn.client, fn.invoice, fn.method, fn.reference, fn.amount, ""].map((h, i) => <th key={i} className={`px-4 py-3 font-label text-label-sm text-slate-gray ${i === 5 ? "text-end" : "text-start"}`}>{h}</th>)}
            </tr></thead>
            <tbody className="divide-y divide-border-subtle">
              {list.map((r) => (
                <tr key={r.payment.id} className="hover:bg-surface-subtle">
                  <td className="px-4 py-3 whitespace-nowrap">{dateLong(r.payment.date, lang)}</td>
                  <td className="px-4 py-3 font-medium">{r.client}</td>
                  <td className="px-4 py-3"><Link href={`${base}/invoices/${r.payment.invoiceId}`} className="font-mono text-electric-blue-text hover:underline" dir="ltr">{r.invoiceNumber}</Link></td>
                  <td className="px-4 py-3">{label(enums, "pay", r.payment.method)}</td>
                  <td className="px-4 py-3 text-slate-gray font-mono text-mono-sm truncate max-w-48" dir="ltr">{r.payment.reference || "—"}</td>
                  <td className="px-4 py-3 text-end font-mono tabular-nums text-success-text whitespace-nowrap">{money(r.payment.amount, lang)}</td>
                  <td className="px-2 py-3 w-10"><button type="button" aria-label={fn.delete} title={fn.delete} onClick={() => remove(r.payment)} className="w-8 h-8 rounded flex items-center justify-center text-slate-gray hover:text-danger hover:bg-danger-container"><X className="w-4 h-4" /></button></td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </main>
  );
}
