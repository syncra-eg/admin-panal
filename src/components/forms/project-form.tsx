"use client";

import { useState, useTransition, type FormEvent } from "react";
import type { Dictionary } from "@/i18n/dictionaries";
import { saveProject, type ProjectInput } from "@/lib/actions/clients";
import { projectStages, type Project } from "@/lib/db/types";
import { toInputDate } from "@/lib/format";
import { label } from "@/lib/labels";
import { Button, Field, Input, Select } from "@/components/ui/kit";
import { Dialog } from "@/components/ui/dialog";
import { useToast } from "@/components/ui/toast";

export type ProjectOptions = { clients: { id: string; name: string }[]; services: { id: string; name: string; durationDays: number; priceFrom: number }[]; users: { id: string; name: string }[] };
type T = { pj: Dictionary["pj"]; enums: Dictionary["enums"] };

export function ProjectFormDialog({
  open, onClose, project, options, t, me, defaultClientId, onSaved,
}: { open: boolean; onClose: () => void; project?: Project | null; options: ProjectOptions; t: T; me: string; defaultClientId?: string; onSaved?: (id: string) => void }) {
  return (
    <Dialog open={open} onClose={onClose} side="end" title={project ? t.pj.editTitle : t.pj.newTitle} closeLabel={t.pj.cancel}>
      <ProjectForm key={project?.id ?? `new-${defaultClientId}`} project={project} options={options} t={t} me={me} defaultClientId={defaultClientId} onClose={onClose} onSaved={onSaved} />
    </Dialog>
  );
}

function ProjectForm({ project, options, t, me, defaultClientId, onClose, onSaved }: { project?: Project | null; options: ProjectOptions; t: T; me: string; defaultClientId?: string; onClose: () => void; onSaved?: (id: string) => void }) {
  const { pj, enums } = t;
  const toast = useToast();
  const [pending, start] = useTransition();
  const [error, setError] = useState("");
  const today = new Date();
  const [serviceId, setServiceId] = useState(project?.serviceId ?? "");
  const svc = options.services.find((s) => s.id === serviceId);
  const [due, setDue] = useState(toInputDate(project?.dueDate ?? new Date(today.getTime() + 14 * 86_400_000).toISOString()));
  const [value, setValue] = useState(String(project?.value ?? ""));
  const [name, setName] = useState(project?.name ?? "");

  const submit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    const get = (k: string) => String(f.get(k) ?? "").trim();
    const input: ProjectInput = {
      name: get("name"), clientId: get("clientId"), serviceId: get("serviceId") || null, stage: get("stage") as Project["stage"],
      progress: project?.progress ?? 0, value: Number(get("value")) || 0, ownerId: get("ownerId"),
      startDate: new Date(get("startDate") || today).toISOString(), dueDate: new Date(get("dueDate") || today).toISOString(), driveUrl: get("driveUrl"),
    };
    if (!input.name || !input.clientId) return setError(pj.required);
    start(async () => {
      const res = await saveProject(project?.id ?? null, input);
      if (!res.ok) return setError(pj.required);
      toast(pj.saved);
      onClose();
      onSaved?.(res.data.id);
    });
  };

  return (
    <form onSubmit={submit} noValidate className="flex flex-col gap-4">
      {error && <p role="alert" className="px-3 py-2 rounded bg-danger-container text-danger-text text-body-sm">{error}</p>}
      <Field label={`${pj.client} *`}>
        <Select name="clientId" defaultValue={project?.clientId ?? defaultClientId ?? ""}>
          <option value="">{pj.choose}</option>
          {options.clients.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
        </Select>
      </Field>
      <Field label={pj.service} hint={!project ? pj.phasesHint : undefined}>
        <Select
          name="serviceId" value={serviceId}
          onChange={(e) => {
            const s = options.services.find((x) => x.id === e.target.value);
            setServiceId(e.target.value);
            if (s && !project) {
              if (!name) setName(s.name);
              if (!value) setValue(String(s.priceFrom));
              setDue(toInputDate(new Date(today.getTime() + s.durationDays * 86_400_000).toISOString()));
            }
          }}
        >
          <option value="">{pj.choose}</option>
          {options.services.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
        </Select>
      </Field>
      <Field label={`${pj.name} *`}><Input name="name" value={name} onChange={(e) => setName(e.target.value)} placeholder={svc?.name} /></Field>
      <div className="grid grid-cols-2 gap-4">
        <Field label={pj.stage}>
          <Select name="stage" defaultValue={project?.stage ?? "discovery"}>
            {projectStages.map((s) => <option key={s} value={s}>{label(enums, "proj", s)}</option>)}
          </Select>
        </Field>
        <Field label={pj.owner}>
          <Select name="ownerId" defaultValue={project?.ownerId ?? me}>
            {options.users.map((u) => <option key={u.id} value={u.id}>{u.name}</option>)}
          </Select>
        </Field>
        <Field label={pj.start}><Input name="startDate" type="date" dir="ltr" defaultValue={toInputDate(project?.startDate ?? today.toISOString())} /></Field>
        <Field label={pj.due}><Input name="dueDate" type="date" dir="ltr" value={due} onChange={(e) => setDue(e.target.value)} /></Field>
        <Field label={`${pj.value} (EGP)`} className="col-span-2"><Input name="value" type="number" min={0} step={500} dir="ltr" className="text-left font-mono" value={value} onChange={(e) => setValue(e.target.value)} /></Field>
      </div>
      <Field label={pj.drive}><Input name="driveUrl" dir="ltr" className="text-left" placeholder="https://drive.google.com/drive/folders/..." defaultValue={project?.driveUrl} /></Field>
      <div className="flex justify-end gap-2 pt-4 border-t border-border-subtle">
        <Button variant="secondary" onClick={onClose}>{pj.cancel}</Button>
        <Button type="submit" loading={pending}>{pj.save}</Button>
      </div>
    </form>
  );
}
