"use client";

import { useState, useTransition } from "react";
import type { Dictionary } from "@/i18n/dictionaries";
import { saveInvoice } from "@/lib/actions/finance";
import type { Invoice, LineItem } from "@/lib/db/types";
import { toInputDate } from "@/lib/format";
import { Button, Field, Input, Select, Textarea } from "@/components/ui/kit";
import { Dialog } from "@/components/ui/dialog";
import { useToast } from "@/components/ui/toast";
import { ItemsEditor } from "./items-editor";
import type { FinanceOptions } from "./options";

type Props = { open: boolean; onClose: () => void; invoice?: Invoice | null; options: FinanceOptions; lang: string; fn: Dictionary["fn"]; defaults?: { clientId?: string; projectId?: string }; onSaved?: (id: string) => void };

export function InvoiceFormDialog(props: Props) {
  return (
    <Dialog open={props.open} onClose={props.onClose} side="end" size="lg" title={props.invoice ? props.fn.editInvoice : props.fn.newInvoice} closeLabel={props.fn.cancel}>
      <InvoiceForm key={props.invoice?.id ?? `new-${props.defaults?.clientId ?? ""}${props.defaults?.projectId ?? ""}`} {...props} />
    </Dialog>
  );
}

const day = 86_400_000;

function InvoiceForm({ invoice, options, lang, fn, defaults, onClose, onSaved }: Props) {
  const toast = useToast();
  const [pending, start] = useTransition();
  const [clientId, setClientId] = useState(invoice?.clientId ?? defaults?.clientId ?? "");
  const [projectId, setProjectId] = useState(invoice?.projectId ?? defaults?.projectId ?? "");
  const [items, setItems] = useState<LineItem[]>(invoice?.items ?? [{ description: "", qty: 1, price: 0 }]);
  const [discount, setDiscount] = useState(invoice?.discount ?? 0);
  const [issue, setIssue] = useState(() => toInputDate(invoice?.issueDate ?? new Date().toISOString()));
  const [due, setDue] = useState(() => toInputDate(invoice?.dueDate ?? new Date(Date.now() + 7 * day).toISOString()));
  const [notes, setNotes] = useState(invoice?.notes ?? options.invoiceNotes);
  const [error, setError] = useState("");
  const projects = options.projects.filter((p) => p.clientId === clientId);

  const submit = (send: boolean) =>
    start(async () => {
      const res = await saveInvoice(invoice?.id ?? null, {
        clientId, projectId: projectId || null, items, discount, notes, send,
        issueDate: new Date(issue || Date.now()).toISOString(), dueDate: new Date(due || Date.now()).toISOString(),
      });
      if (!res.ok) return setError(fn.required);
      toast(fn.saved);
      onClose();
      onSaved?.(res.data.id);
    });

  return (
    <form onSubmit={(e) => { e.preventDefault(); submit(false); }} noValidate className="flex flex-col gap-5">
      <div className="grid grid-cols-2 gap-4">
        <Field label={`${fn.client} *`}>
          <Select value={clientId} onChange={(e) => { setClientId(e.target.value); setProjectId(""); setError(""); }} aria-invalid={!!error && !clientId}>
            <option value="">{fn.choose}</option>
            {options.clients.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
          </Select>
        </Field>
        <Field label={fn.project}>
          <Select value={projectId} onChange={(e) => setProjectId(e.target.value)} disabled={!clientId}>
            <option value="">{fn.noProject}</option>
            {projects.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
          </Select>
        </Field>
        <Field label={fn.issued}><Input type="date" value={issue} onChange={(e) => setIssue(e.target.value)} dir="ltr" /></Field>
        <Field label={fn.due}><Input type="date" value={due} onChange={(e) => setDue(e.target.value)} dir="ltr" /></Field>
      </div>
      <div>
        <p className="font-label text-label-lg mb-2">{fn.items}</p>
        <ItemsEditor items={items} onChange={(i) => { setItems(i); setError(""); }} discount={discount} onDiscount={setDiscount} services={options.services} lang={lang} fn={fn} />
      </div>
      <Field label={fn.notes} hint={fn.notesHint}><Textarea rows={3} value={notes} onChange={(e) => setNotes(e.target.value)} /></Field>
      {error && <p role="alert" className="text-body-sm text-danger-text bg-danger-container rounded px-3 py-2">{error}</p>}
      <div className="flex justify-end gap-2 pt-4 border-t border-border-subtle">
        <Button variant="ghost" onClick={onClose}>{fn.cancel}</Button>
        <Button variant="secondary" type="submit" loading={pending}>{invoice ? fn.save : fn.saveDraft}</Button>
        {!invoice?.sent && <Button onClick={() => submit(true)} loading={pending}>{fn.saveSend}</Button>}
      </div>
    </form>
  );
}
