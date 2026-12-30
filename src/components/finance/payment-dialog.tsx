"use client";

import { useState, useTransition } from "react";
import type { Dictionary } from "@/i18n/dictionaries";
import { fill } from "@/i18n/config";
import { recordPayment } from "@/lib/actions/finance";
import { paymentMethods, type PaymentMethod } from "@/lib/db/types";
import { money, toInputDate } from "@/lib/format";
import { label } from "@/lib/labels";
import { Button, Field, Input, Select } from "@/components/ui/kit";
import { Dialog } from "@/components/ui/dialog";
import { useToast } from "@/components/ui/toast";

export type PayTarget = { id: string; number: string; balance: number } | null;

export function PaymentDialog({ target, onClose, lang, fn, enums }: { target: PayTarget; onClose: () => void; lang: string; fn: Dictionary["fn"]; enums: Dictionary["enums"] }) {
  return (
    <Dialog open={!!target} onClose={onClose} size="sm" title={target ? fill(fn.recordFor, { number: target.number }) : ""} closeLabel={fn.cancel}>
      {target && <PaymentForm key={target.id} target={target} onClose={onClose} lang={lang} fn={fn} enums={enums} />}
    </Dialog>
  );
}

function PaymentForm({ target, onClose, lang, fn, enums }: { target: NonNullable<PayTarget>; onClose: () => void; lang: string; fn: Dictionary["fn"]; enums: Dictionary["enums"] }) {
  const toast = useToast();
  const [pending, start] = useTransition();
  const [amount, setAmount] = useState(String(target.balance));
  const [method, setMethod] = useState<PaymentMethod>("instapay");
  const [date, setDate] = useState(() => toInputDate(new Date().toISOString()));
  const [reference, setReference] = useState("");
  const [error, setError] = useState("");
  const n = Number(amount);

  return (
    <form noValidate className="flex flex-col gap-4" onSubmit={(e) => {
      e.preventDefault();
      if (!(n > 0)) return setError(fn.amountError);
      start(async () => {
        await recordPayment({ invoiceId: target.id, amount: n, method, date: new Date(date || Date.now()).toISOString(), reference });
        toast(fn.paymentRecorded);
        onClose();
      });
    }}>
      <Field label={`${fn.amount} *`} error={error} hint={n > target.balance && target.balance > 0 ? fill(fn.overpay, { amount: money(target.balance, lang) }) : undefined}>
        <div className="flex gap-2">
          <Input type="number" min={1} value={amount} onChange={(e) => { setAmount(e.target.value); setError(""); }} dir="ltr" className="font-mono" autoFocus aria-invalid={!!error} />
          <Button variant="secondary" size="sm" onClick={() => setAmount(String(target.balance))}>{fn.payFull}</Button>
        </div>
      </Field>
      <div className="grid grid-cols-2 gap-4">
        <Field label={fn.method}>
          <Select value={method} onChange={(e) => setMethod(e.target.value as PaymentMethod)}>
            {paymentMethods.map((m) => <option key={m} value={m}>{label(enums, "pay", m)}</option>)}
          </Select>
        </Field>
        <Field label={fn.date}><Input type="date" value={date} onChange={(e) => setDate(e.target.value)} dir="ltr" /></Field>
      </div>
      <Field label={fn.reference} hint={fn.referenceHint}><Input value={reference} onChange={(e) => setReference(e.target.value)} dir="ltr" /></Field>
      <div className="flex justify-end gap-2 pt-4 border-t border-border-subtle">
        <Button variant="secondary" onClick={onClose}>{fn.cancel}</Button>
        <Button type="submit" loading={pending}>{fn.confirmPayment}</Button>
      </div>
    </form>
  );
}
