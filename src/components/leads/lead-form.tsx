"use client";

import { useState, useTransition, type FormEvent } from "react";
import type { Dictionary } from "@/i18n/dictionaries";
import { fill } from "@/i18n/config";
import { createLead, updateLead, type LeadInput } from "@/lib/actions/leads";
import { leadSources, leadStages, type Lead } from "@/lib/db/types";
import { label } from "@/lib/labels";
import { Button, Field, Input, Select, Textarea } from "@/components/ui/kit";
import { Dialog } from "@/components/ui/dialog";
import { useToast } from "@/components/ui/toast";

export type LeadFormOptions = {
  services: { id: string; name: string }[];
  users: { id: string; name: string }[];
  tags: string[];
  industries: string[];
  cities: string[];
  lostReasons: string[];
  /** For the duplicate check */
  phones: { id: string; phone: string; company: string }[];
};

type Props = {
  open: boolean;
  onClose: () => void;
  lead?: Lead | null;
  options: LeadFormOptions;
  t: { lf: Dictionary["lf"]; enums: Dictionary["enums"]; lv: Dictionary["lv"] };
  defaultOwnerId: string;
  defaultStage?: Lead["stage"];
  onSaved?: (id: string) => void;
};

const digits = (p: string) => p.replace(/\D/g, "").replace(/^20/, "").replace(/^0/, "");
const toLocal = (iso: string | null) => (iso ? new Date(new Date(iso).getTime() - new Date().getTimezoneOffset() * 60_000).toISOString().slice(0, 16) : "");

/** Add / edit lead drawer. Used on the leads list, pipeline and lead profile. */
export function LeadFormDialog({ open, onClose, lead, options, t, defaultOwnerId, defaultStage, onSaved }: Props) {
  return (
    <Dialog open={open} onClose={onClose} side="end" size="md" title={lead ? t.lf.editTitle : t.lf.newTitle} closeLabel={t.lf.cancel}>
      {/* key: reset the form whenever another lead opens */}
      <LeadForm key={lead?.id ?? `new-${defaultStage}`} lead={lead} options={options} t={t} defaultOwnerId={defaultOwnerId} defaultStage={defaultStage} onClose={onClose} onSaved={onSaved} />
    </Dialog>
  );
}

function LeadForm({ lead, options, t, defaultOwnerId, defaultStage, onClose, onSaved }: Omit<Props, "open">) {
  const toast = useToast();
  const [pending, start] = useTransition();
  const [tags, setTags] = useState<string[]>(lead?.tags ?? []);
  const [stage, setStage] = useState(lead?.stage ?? defaultStage ?? "new");
  const [errors, setErrors] = useState<Record<string, string>>({});
  const { lf, enums } = t;

  const submit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    const get = (k: string) => String(f.get(k) ?? "").trim();
    const input: LeadInput & { lostReason?: string | null } = {
      company: get("company"),
      contactName: get("contactName"),
      phone: get("phone"),
      email: get("email"),
      website: get("website"),
      city: get("city"),
      industry: get("industry"),
      source: get("source") as LeadInput["source"],
      stage: get("stage") as LeadInput["stage"],
      serviceId: get("serviceId") || null,
      value: Number(get("value")) || 0,
      ownerId: get("ownerId"),
      tags,
      notes: get("notes"),
      nextFollowUpAt: get("followUp") ? new Date(get("followUp")).toISOString() : null,
      ...(get("stage") === "lost" ? { lostReason: get("lostReason") || null } : {}),
    };

    const errs: Record<string, string> = {};
    if (!input.company) errs.company = lf.companyRequired;
    if (input.phone) {
      const d = digits(input.phone);
      if (!/^1[0125]\d{8}$/.test(d)) errs.phone = lf.phoneInvalid;
      else {
        const dup = options.phones.find((p) => p.id !== lead?.id && digits(p.phone) === d);
        if (dup) errs.phone = fill(lf.duplicate, { name: dup.company });
      }
    }
    if (input.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(input.email)) errs.email = lf.emailInvalid;
    setErrors(errs);
    if (Object.keys(errs).length) return;

    start(async () => {
      const res = lead ? await updateLead(lead.id, input) : await createLead(input);
      if (!res.ok) {
        toast(lf.companyRequired, "error");
        return;
      }
      toast(lead ? t.lv.saved : t.lv.created);
      onSaved?.(lead?.id ?? (res.data as { id: string }).id);
      onClose();
    });
  };

  return (
    <form onSubmit={submit} noValidate className="flex flex-col gap-4">
      <Field label={`${lf.company} *`} error={errors.company}>
        <Input name="company" defaultValue={lead?.company} aria-invalid={!!errors.company} />
      </Field>
      <div className="grid grid-cols-2 gap-4">
        <Field label={lf.contactName}>
          <Input name="contactName" defaultValue={lead?.contactName} />
        </Field>
        <Field label={lf.phone} error={errors.phone} hint={lf.phoneHint}>
          <Input name="phone" dir="ltr" inputMode="tel" className="text-left font-mono" defaultValue={lead?.phone} aria-invalid={!!errors.phone} placeholder="010 1234 5678" />
        </Field>
        <Field label={lf.email} error={errors.email}>
          <Input name="email" type="email" dir="ltr" className="text-left" defaultValue={lead?.email} aria-invalid={!!errors.email} />
        </Field>
        <Field label={lf.website}>
          <Input name="website" dir="ltr" className="text-left" defaultValue={lead?.website} placeholder="example.com" />
        </Field>
        <Field label={lf.city}>
          <Input name="city" list="lead-cities" defaultValue={lead?.city} />
        </Field>
        <Field label={lf.industry}>
          <Input name="industry" list="lead-industries" defaultValue={lead?.industry} />
        </Field>
        <Field label={lf.source}>
          <Select name="source" defaultValue={lead?.source ?? "website"}>
            {leadSources.map((s) => <option key={s} value={s}>{label(enums, "source", s)}</option>)}
          </Select>
        </Field>
        <Field label={lf.stage}>
          <Select name="stage" value={stage} onChange={(e) => setStage(e.target.value as typeof stage)}>
            {leadStages.map((s) => <option key={s} value={s}>{label(enums, "stage", s)}</option>)}
          </Select>
        </Field>
        {stage === "lost" && (
          <Field label={lf.lostReason} className="col-span-2">
            <Select name="lostReason" defaultValue={lead?.lostReason ?? ""}>
              <option value="">{lf.choose}</option>
              {options.lostReasons.map((r) => <option key={r} value={r}>{r}</option>)}
            </Select>
          </Field>
        )}
        <Field label={lf.service}>
          <Select name="serviceId" defaultValue={lead?.serviceId ?? ""}>
            <option value="">{lf.noService}</option>
            {options.services.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
          </Select>
        </Field>
        <Field label={lf.value}>
          <Input name="value" type="number" min={0} step={500} dir="ltr" className="text-left font-mono" defaultValue={lead?.value ?? ""} />
        </Field>
        <Field label={lf.owner}>
          <Select name="ownerId" defaultValue={lead?.ownerId ?? defaultOwnerId}>
            {options.users.map((u) => <option key={u.id} value={u.id}>{u.name}</option>)}
          </Select>
        </Field>
        <Field label={lf.followUp}>
          <Input name="followUp" type="datetime-local" dir="ltr" defaultValue={toLocal(lead?.nextFollowUpAt ?? null)} />
        </Field>
      </div>

      <div className="flex flex-col gap-1.5">
        <span className="font-label text-label-lg text-midnight-navy">{lf.tags}</span>
        <div className="flex flex-wrap gap-2">
          {Array.from(new Set([...options.tags, ...tags])).map((tag) => {
            const on = tags.includes(tag);
            return (
              <button
                key={tag} type="button" aria-pressed={on}
                onClick={() => setTags((all) => (on ? all.filter((x) => x !== tag) : [...all, tag]))}
                className={`px-2.5 py-1 rounded-full border text-label-sm transition-colors ${on ? "bg-electric-blue-container border-electric-blue text-electric-blue-text" : "bg-surface border-border-subtle text-slate-gray hover:border-border-strong"}`}
              >
                {tag}
              </button>
            );
          })}
        </div>
      </div>

      <Field label={lf.notes}>
        <Textarea name="notes" rows={3} defaultValue={lead?.notes} />
      </Field>

      <datalist id="lead-cities">{options.cities.map((c) => <option key={c} value={c} />)}</datalist>
      <datalist id="lead-industries">{options.industries.map((c) => <option key={c} value={c} />)}</datalist>

      <div className="flex justify-end gap-2 pt-2 border-t border-border-subtle -mx-6 px-6 sticky bottom-0 bg-surface pb-1">
        <Button variant="secondary" onClick={onClose}>{lf.cancel}</Button>
        <Button type="submit" loading={pending}>{lead ? lf.save : lf.create}</Button>
      </div>
    </form>
  );
}
