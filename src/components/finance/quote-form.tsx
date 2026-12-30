"use client";

import { useState, useTransition } from "react";
import type { Dictionary } from "@/i18n/dictionaries";
import { saveQuote } from "@/lib/actions/finance";
import type { LineItem, Quote } from "@/lib/db/types";
import { toInputDate } from "@/lib/format";
import { Button, Field, Input, Select, Textarea } from "@/components/ui/kit";
import { Dialog } from "@/components/ui/dialog";
import { useToast } from "@/components/ui/toast";
import { ItemsEditor } from "./items-editor";
import type { FinanceOptions } from "./options";

type Props = { open: boolean; onClose: () => void; quote?: Quote | null; options: FinanceOptions; lang: string; fn: Dictionary["fn"]; defaults?: { leadId?: string; clientId?: string }; onSaved?: (id: string) => void };

export function QuoteFormDialog(props: Props) {
  return (
    <Dialog open={props.open} onClose={props.onClose} side="end" size="lg" title={props.quote ? props.fn.editQuote : props.fn.newQuote} closeLabel={props.fn.cancel}>
      <QuoteForm key={props.quote?.id ?? `new-${props.defaults?.leadId ?? ""}${props.defaults?.clientId ?? ""}`} {...props} />
    </Dialog>
  );
}

function QuoteForm({ quote, options, lang, fn, defaults, onClose, onSaved }: Props) {
  const toast = useToast();
  const [pending, start] = useTransition();
  const initialTo = quote ? (quote.clientId ? `c:${quote.clientId}` : `l:${quote.leadId}`) : defaults?.clientId ? `c:${defaults.clientId}` : defaults?.leadId ? `l:${defaults.leadId}` : "";
  const [to, setTo] = useState(initialTo);
  const [items, setItems] = useState<LineItem[]>(quote?.items ?? [{ description: "", qty: 1, price: 0 }]);
  const [discount, setDiscount] = useState(quote?.discount ?? 0);
  const [valid, setValid] = useState(() => toInputDate(quote?.validUntil ?? new Date(Date.now() + 14 * 86_400_000).toISOString()));
  const [notes, setNotes] = useState(quote?.notes ?? "");
  const [error, setError] = useState("");

  // A lead linked from a profile may already be a client and filtered out of the lists; keep it selectable.
  const leadKnown = !defaults?.leadId || options.leads.some((l) => l.id === defaults.leadId);

  const submit = (send: boolean) => {
    const [kind, id] = to.split(":");
    start(async () => {
      const res = await saveQuote(quote?.id ?? null, {
        leadId: kind === "l" ? id : null, clientId: kind === "c" ? id : null, items, discount,
        validUntil: new Date(valid || Date.now()).toISOString(), notes, ...(send ? { status: "sent" } : quote ? {} : { status: "draft" }),
      });
      if (!res.ok) return setError(fn.required);
      toast(fn.saved);
      onClose();
      onSaved?.(res.data.id);
    });
  };

  return (
    <form onSubmit={(e) => { e.preventDefault(); submit(false); }} noValidate className="flex flex-col gap-5">
      <div className="grid grid-cols-2 gap-4">
        <Field label={`${fn.to} *`}>
          <Select value={to} onChange={(e) => { setTo(e.target.value); setError(""); }} aria-invalid={!!error && !to}>
            <option value="">{fn.choose}</option>
            <optgroup label={fn.clientsGroup}>{options.clients.map((c) => <option key={c.id} value={`c:${c.id}`}>{c.name}</option>)}</optgroup>
            <optgroup label={fn.leadsGroup}>
              {!leadKnown && <option value={`l:${defaults!.leadId}`}>{defaults!.leadId}</option>}
              {options.leads.map((l) => <option key={l.id} value={`l:${l.id}`}>{l.name}</option>)}
            </optgroup>
          </Select>
        </Field>
        <Field label={fn.validUntil}><Input type="date" value={valid} onChange={(e) => setValid(e.target.value)} dir="ltr" /></Field>
      </div>
      <div>
        <p className="font-label text-label-lg mb-2">{fn.items}</p>
        <ItemsEditor items={items} onChange={(i) => { setItems(i); setError(""); }} discount={discount} onDiscount={setDiscount} services={options.services} lang={lang} fn={fn} />
      </div>
      <Field label={fn.notes} hint={fn.notesHint}><Textarea rows={3} value={notes} onChange={(e) => setNotes(e.target.value)} /></Field>
      {error && <p role="alert" className="text-body-sm text-danger-text bg-danger-container rounded px-3 py-2">{error}</p>}
      <div className="flex justify-end gap-2 pt-4 border-t border-border-subtle">
        <Button variant="ghost" onClick={onClose}>{fn.cancel}</Button>
        <Button variant="secondary" type="submit" loading={pending}>{quote ? fn.save : fn.saveDraft}</Button>
        {(!quote || quote.status === "draft") && <Button onClick={() => submit(true)} loading={pending}>{fn.saveSend}</Button>}
      </div>
    </form>
  );
}
