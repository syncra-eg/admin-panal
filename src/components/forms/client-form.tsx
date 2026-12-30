"use client";

import { useState, useTransition, type FormEvent } from "react";
import type { Dictionary } from "@/i18n/dictionaries";
import { saveClient, type ClientInput } from "@/lib/actions/clients";
import type { Client } from "@/lib/db/types";
import { label } from "@/lib/labels";
import { Button, Field, Input, Select } from "@/components/ui/kit";
import { Dialog } from "@/components/ui/dialog";
import { useToast } from "@/components/ui/toast";

export function ClientFormDialog({
  open, onClose, client, t, onSaved,
}: { open: boolean; onClose: () => void; client?: Client | null; t: { cl: Dictionary["cl"]; enums: Dictionary["enums"] }; onSaved?: (id: string) => void }) {
  return (
    <Dialog open={open} onClose={onClose} side="end" title={client ? t.cl.editTitle : t.cl.newTitle} closeLabel={t.cl.cancel}>
      <ClientForm key={client?.id ?? "new"} client={client} t={t} onClose={onClose} onSaved={onSaved} />
    </Dialog>
  );
}

function ClientForm({ client, t, onClose, onSaved }: { client?: Client | null; t: { cl: Dictionary["cl"]; enums: Dictionary["enums"] }; onClose: () => void; onSaved?: (id: string) => void }) {
  const { cl, enums } = t;
  const toast = useToast();
  const [pending, start] = useTransition();
  const [error, setError] = useState("");

  const submit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    const get = (k: string) => String(f.get(k) ?? "").trim();
    const input: ClientInput = {
      name: get("name"), contactName: get("contactName"), phone: get("phone"), email: get("email"), city: get("city"),
      industry: get("industry"), driveUrl: get("driveUrl"), status: (get("status") || "active") as Client["status"],
    };
    if (!input.name) return setError(cl.nameRequired);
    start(async () => {
      const res = await saveClient(client?.id ?? null, input);
      if (!res.ok) return setError(cl.nameRequired);
      toast(cl.saved);
      onClose();
      onSaved?.(res.data.id);
    });
  };

  return (
    <form onSubmit={submit} noValidate className="flex flex-col gap-4">
      <Field label={`${cl.name} *`} error={error}>
        <Input name="name" defaultValue={client?.name} aria-invalid={!!error} />
      </Field>
      <div className="grid grid-cols-2 gap-4">
        <Field label={cl.contactName}><Input name="contactName" defaultValue={client?.contactName} /></Field>
        <Field label={cl.phone}><Input name="phone" dir="ltr" className="text-left font-mono" defaultValue={client?.phone} /></Field>
        <Field label={cl.email}><Input name="email" type="email" dir="ltr" className="text-left" defaultValue={client?.email} /></Field>
        <Field label={cl.city}><Input name="city" defaultValue={client?.city} /></Field>
        <Field label={cl.industry}><Input name="industry" defaultValue={client?.industry} /></Field>
        <Field label={cl.status}>
          <Select name="status" defaultValue={client?.status ?? "active"}>
            {(["active", "paused", "former"] as const).map((s) => <option key={s} value={s}>{label(enums, "client", s)}</option>)}
          </Select>
        </Field>
      </div>
      <Field label={cl.drive} hint={cl.driveHint}>
        <Input name="driveUrl" dir="ltr" className="text-left" placeholder="https://drive.google.com/drive/folders/..." defaultValue={client?.driveUrl} />
      </Field>
      <div className="flex justify-end gap-2 pt-4 border-t border-border-subtle">
        <Button variant="secondary" onClick={onClose}>{cl.cancel}</Button>
        <Button type="submit" loading={pending}>{cl.save}</Button>
      </div>
    </form>
  );
}
