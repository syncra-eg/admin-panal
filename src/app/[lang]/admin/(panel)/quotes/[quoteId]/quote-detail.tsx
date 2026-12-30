"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { Check, Copy, MessageCircle, Pencil, Printer, Receipt, Send, Trash2, X } from "lucide-react";
import type { Dictionary } from "@/i18n/dictionaries";
import { fill } from "@/i18n/config";
import { deleteQuote, invoiceFromQuote, setQuoteStatus } from "@/lib/actions/finance";
import { phoneDigits } from "@/lib/import-clean";
import type { Quote } from "@/lib/db/types";
import { dateLong, money } from "@/lib/format";
import { label } from "@/lib/labels";
import { quoteTone } from "@/lib/tones";
import { Badge, Button } from "@/components/ui/kit";
import { Dialog } from "@/components/ui/dialog";
import { useToast } from "@/components/ui/toast";
import { DocSheet } from "@/components/finance/doc-sheet";
import { QuoteFormDialog } from "@/components/finance/quote-form";
import type { FinanceOptions } from "@/components/finance/options";

type Party = { name: string; contact: string; phone: string; href: string };

export function QuoteDetail({ lang, now, quote, total, party, invoiceId, options, t }: {
  lang: string; now: number; quote: Quote; total: number; party: Party; invoiceId: string | null; options: FinanceOptions; t: { fn: Dictionary["fn"]; enums: Dictionary["enums"] };
}) {
  const { fn, enums } = t;
  const router = useRouter();
  const toast = useToast();
  const [pending, start] = useTransition();
  const [edit, setEdit] = useState(false);
  const [confirm, setConfirm] = useState(false);
  const base = `/${lang}/admin`;
  const status = (s: Quote["status"]) => start(async () => { await setQuoteStatus(quote.id, s); toast(fn.statusChanged); });
  const daysLeft = Math.ceil((new Date(quote.validUntil).getTime() - now) / 86_400_000);
  const wa = `https://wa.me/20${phoneDigits(party.phone)}?text=${encodeURIComponent(fill(fn.waQuote, { name: party.contact || party.name, number: quote.number, total: money(total, lang), date: dateLong(quote.validUntil, lang) }))}`;

  return (
    <main className="p-6 flex flex-col gap-5">
      <div className="no-print flex items-center justify-between gap-3 flex-wrap bg-surface border border-border-subtle rounded-md px-4 py-3">
        <div className="flex items-center gap-3">
          <span className="font-mono text-body-md" dir="ltr">{quote.number}</span>
          <Badge tone={quoteTone[quote.status]}>{label(enums, "q", quote.status)}</Badge>
          {party.href && <Link href={`${base}${party.href}`} className="text-body-sm text-electric-blue-text hover:underline">{party.name}</Link>}
          {quote.status === "sent" && <span className={`text-label-sm ${daysLeft < 0 ? "text-danger-text" : "text-slate-gray"}`}>{daysLeft < 0 ? fn.expired : fill(fn.daysLeft, { count: daysLeft })}</span>}
        </div>
        <div className="flex items-center gap-2 flex-wrap">
          {quote.status === "draft" && <Button onClick={() => status("sent")} loading={pending}><Send className="w-4 h-4" />{fn.markSent}</Button>}
          {quote.status === "sent" && <>
            <Button onClick={() => status("accepted")} loading={pending}><Check className="w-4 h-4" />{fn.markAccepted}</Button>
            <Button variant="secondary" onClick={() => status("rejected")}><X className="w-4 h-4" />{fn.markRejected}</Button>
          </>}
          {quote.status === "rejected" && <Button variant="secondary" onClick={() => status("draft")}>{fn.backToDraft}</Button>}
          {invoiceId ? (
            <Link href={`${base}/invoices/${invoiceId}`} className="inline-flex items-center gap-1.5 px-3 py-2 rounded border border-border-subtle font-label text-label-lg hover:bg-surface-subtle"><Receipt className="w-4 h-4" />{fn.viewInvoice}</Link>
          ) : quote.status !== "rejected" && (
            <Button variant={quote.status === "accepted" ? "primary" : "secondary"} onClick={() => start(async () => { const r = await invoiceFromQuote(quote.id); if (r.ok) { toast(fn.invoiceCreated); router.push(`${base}/invoices/${r.data.id}`); } })}><Receipt className="w-4 h-4" />{fn.toInvoice}</Button>
          )}
          <span className="w-px h-6 bg-border-subtle mx-1" />
          {party.phone && <a href={wa} target="_blank" rel="noreferrer" title={fn.whatsapp} aria-label={fn.whatsapp} className="w-9 h-9 rounded border border-border-subtle flex items-center justify-center text-success hover:bg-surface-subtle"><MessageCircle className="w-4 h-4" /></a>}
          <button type="button" title={fn.copyLink} aria-label={fn.copyLink} onClick={() => { navigator.clipboard?.writeText(location.href); toast(fn.copied); }} className="w-9 h-9 rounded border border-border-subtle flex items-center justify-center text-slate-gray hover:bg-surface-subtle"><Copy className="w-4 h-4" /></button>
          <button type="button" title={fn.print} aria-label={fn.print} onClick={() => window.print()} className="w-9 h-9 rounded border border-border-subtle flex items-center justify-center text-slate-gray hover:bg-surface-subtle"><Printer className="w-4 h-4" /></button>
          <button type="button" title={fn.edit} aria-label={fn.edit} onClick={() => setEdit(true)} className="w-9 h-9 rounded border border-border-subtle flex items-center justify-center text-slate-gray hover:bg-surface-subtle"><Pencil className="w-4 h-4" /></button>
          <button type="button" title={fn.delete} aria-label={fn.delete} onClick={() => setConfirm(true)} className="w-9 h-9 rounded border border-border-subtle flex items-center justify-center text-danger hover:bg-danger-container"><Trash2 className="w-4 h-4" /></button>
        </div>
      </div>

      <DocSheet company={options.company} kind="quote" number={quote.number} party={party.name} contact={party.contact} items={quote.items} discount={quote.discount} notes={quote.notes} lang={lang} fn={fn}
        meta={[{ label: fn.issued, value: dateLong(quote.issueDate, lang) }, { label: fn.validUntil, value: dateLong(quote.validUntil, lang) }]} />

      <QuoteFormDialog open={edit} onClose={() => setEdit(false)} quote={quote} options={options} lang={lang} fn={fn} />
      <Dialog open={confirm} onClose={() => setConfirm(false)} size="sm" title={fn.delete} closeLabel={fn.cancel}
        footer={<><Button variant="secondary" onClick={() => setConfirm(false)}>{fn.cancel}</Button><Button variant="danger" loading={pending} onClick={() => start(async () => { await deleteQuote(quote.id); toast(fn.deleted); router.push(`${base}/quotes`); })}>{fn.delete}</Button></>}>
        <p className="text-body-sm text-slate-gray">{fn.confirmDeleteQuote}</p>
      </Dialog>
    </main>
  );
}
