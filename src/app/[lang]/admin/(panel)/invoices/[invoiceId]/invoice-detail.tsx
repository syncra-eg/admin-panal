"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { Copy, MessageCircle, Pencil, Printer, Send, Trash2, Wallet, X } from "lucide-react";
import type { Dictionary } from "@/i18n/dictionaries";
import { fill } from "@/i18n/config";
import { deleteInvoice, deletePayment, restorePayment, sendInvoice } from "@/lib/actions/finance";
import { phoneDigits } from "@/lib/import-clean";
import type { Invoice, InvoiceStatus, Payment } from "@/lib/db/types";
import { dateLong, money } from "@/lib/format";
import { label } from "@/lib/labels";
import { invoiceTone } from "@/lib/tones";
import { Badge, Button, Card } from "@/components/ui/kit";
import { Dialog } from "@/components/ui/dialog";
import { useToast } from "@/components/ui/toast";
import { DocSheet } from "@/components/finance/doc-sheet";
import { InvoiceFormDialog } from "@/components/finance/invoice-form";
import { PaymentDialog, type PayTarget } from "@/components/finance/payment-dialog";
import type { FinanceOptions } from "@/components/finance/options";

export function InvoiceDetail({ lang, invoice, total, paid, status, client, project, payments, options, t }: {
  lang: string; invoice: Invoice; total: number; paid: number; status: InvoiceStatus;
  client: { id: string; name: string; contact: string; phone: string }; project: { id: string; name: string } | null;
  payments: Payment[]; options: FinanceOptions; t: { fn: Dictionary["fn"]; enums: Dictionary["enums"] };
}) {
  const { fn, enums } = t;
  const router = useRouter();
  const toast = useToast();
  const [pending, start] = useTransition();
  const [edit, setEdit] = useState(false);
  const [pay, setPay] = useState<PayTarget>(null);
  const [confirm, setConfirm] = useState(false);
  const base = `/${lang}/admin`;
  const balance = Math.max(0, total - paid);
  const wa = `https://wa.me/20${phoneDigits(client.phone)}?text=${encodeURIComponent(fill(fn.waInvoice, { name: client.contact || client.name, number: invoice.number, total: money(balance || total, lang), date: dateLong(invoice.dueDate, lang) }))}`;
  const icon = "w-9 h-9 rounded border border-border-subtle flex items-center justify-center hover:bg-surface-subtle";

  return (
    <main className="p-6 flex flex-col gap-5">
      <div className="no-print flex items-center justify-between gap-3 flex-wrap bg-surface border border-border-subtle rounded-md px-4 py-3">
        <div className="flex items-center gap-3 flex-wrap">
          <span className="font-mono text-body-md" dir="ltr">{invoice.number}</span>
          <Badge tone={invoiceTone[status]}>{label(enums, "inv", status)}</Badge>
          <Link href={`${base}/clients/${client.id}`} className="text-body-sm text-electric-blue-text hover:underline">{client.name}</Link>
          {project && <Link href={`${base}/projects/${project.id}`} className="text-body-sm text-slate-gray hover:underline">· {project.name}</Link>}
        </div>
        <div className="flex items-center gap-2">
          {status === "draft" && <Button variant="secondary" loading={pending} onClick={() => start(async () => { await sendInvoice(invoice.id); toast(fn.invoiceSent); })}><Send className="w-4 h-4" />{fn.sendInvoice}</Button>}
          {status !== "paid" && <Button onClick={() => setPay({ id: invoice.id, number: invoice.number, balance })}><Wallet className="w-4 h-4" />{fn.recordPayment}</Button>}
          <span className="w-px h-6 bg-border-subtle mx-1" />
          {client.phone && <a href={wa} target="_blank" rel="noreferrer" title={fn.whatsapp} aria-label={fn.whatsapp} className={`${icon} text-success`}><MessageCircle className="w-4 h-4" /></a>}
          <button type="button" title={fn.copyLink} aria-label={fn.copyLink} onClick={() => { navigator.clipboard?.writeText(location.href); toast(fn.copied); }} className={`${icon} text-slate-gray`}><Copy className="w-4 h-4" /></button>
          <button type="button" title={fn.print} aria-label={fn.print} onClick={() => window.print()} className={`${icon} text-slate-gray`}><Printer className="w-4 h-4" /></button>
          <button type="button" title={fn.edit} aria-label={fn.edit} onClick={() => setEdit(true)} className={`${icon} text-slate-gray`}><Pencil className="w-4 h-4" /></button>
          {paid === 0 && <button type="button" title={fn.delete} aria-label={fn.delete} onClick={() => setConfirm(true)} className={`${icon} text-danger hover:bg-danger-container`}><Trash2 className="w-4 h-4" /></button>}
        </div>
      </div>

      <div className="grid grid-cols-12 gap-5 items-start">
        <div className="col-span-12 2xl:col-span-8">
          <DocSheet company={options.company} kind="invoice" number={invoice.number} party={client.name} contact={client.contact} items={invoice.items} discount={invoice.discount} notes={invoice.notes} lang={lang} fn={fn}
            meta={[{ label: fn.issued, value: dateLong(invoice.issueDate, lang) }, { label: fn.due, value: dateLong(invoice.dueDate, lang) }]}
            footer={paid > 0 ? <>
              <div className="flex justify-between text-success-text"><dt>{fn.paid}</dt><dd className="font-mono tabular-nums">− {money(paid, lang)}</dd></div>
              <div className="flex justify-between font-semibold"><dt>{fn.balance}</dt><dd className="font-mono tabular-nums">{money(balance, lang)}</dd></div>
            </> : undefined} />
        </div>
        <div className="col-span-12 2xl:col-span-4 no-print">
          <Card title={fn.payments}>
            {payments.length === 0 ? <p className="text-body-sm text-slate-gray">{fn.noPayments}</p> : (
              <ul className="flex flex-col divide-y divide-border-subtle">
                {payments.map((p) => (
                  <li key={p.id} className="py-2.5 flex items-center gap-3">
                    <div className="flex-1 min-w-0">
                      <p className="font-mono tabular-nums text-body-sm">{money(p.amount, lang)}</p>
                      <p className="text-label-sm text-slate-gray truncate">{dateLong(p.date, lang)} · {label(enums, "pay", p.method)}{p.reference && ` · ${p.reference}`}</p>
                    </div>
                    <button type="button" aria-label={fn.delete} title={fn.delete} onClick={() => start(async () => {
                      const r = await deletePayment(p.id);
                      const removed = r.data.removed;
                      if (removed) toast(fn.paymentDeleted, "success", { label: fn.undo, run: () => start(async () => { await restorePayment(removed); }) });
                    })} className="w-7 h-7 rounded flex items-center justify-center text-slate-gray hover:text-danger hover:bg-danger-container"><X className="w-3.5 h-3.5" /></button>
                  </li>
                ))}
              </ul>
            )}
            <dl className="mt-3 pt-3 border-t border-border-subtle grid grid-cols-2 gap-2 text-body-sm">
              <dt className="text-slate-gray">{fn.total}</dt><dd className="text-end font-mono tabular-nums">{money(total, lang)}</dd>
              <dt className="text-slate-gray">{fn.paid}</dt><dd className="text-end font-mono tabular-nums text-success-text">{money(paid, lang)}</dd>
              <dt className="font-semibold">{fn.balance}</dt><dd className="text-end font-mono tabular-nums font-semibold">{money(balance, lang)}</dd>
            </dl>
          </Card>
        </div>
      </div>

      <InvoiceFormDialog open={edit} onClose={() => setEdit(false)} invoice={invoice} options={options} lang={lang} fn={fn} />
      <PaymentDialog target={pay} onClose={() => setPay(null)} lang={lang} fn={fn} enums={enums} />
      <Dialog open={confirm} onClose={() => setConfirm(false)} size="sm" title={fn.delete} closeLabel={fn.cancel}
        footer={<><Button variant="secondary" onClick={() => setConfirm(false)}>{fn.cancel}</Button><Button variant="danger" loading={pending} onClick={() => start(async () => { const r = await deleteInvoice(invoice.id); if (r.ok) { toast(fn.deleted); router.push(`${base}/invoices`); } else toast(fn.hasPayments, "error"); })}>{fn.delete}</Button></>}>
        <p className="text-body-sm text-slate-gray">{fn.confirmDeleteInvoice}</p>
      </Dialog>
    </main>
  );
}
