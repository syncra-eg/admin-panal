"use client";

import { useMemo, useState, useTransition } from "react";
import { Copy, Eye, EyeOff, FileText, GripVertical, MoreHorizontal, Plus, Repeat, Search, Trash2, X, ExternalLink } from "lucide-react";
import type { Dictionary } from "@/i18n/dictionaries";
import { fill } from "@/i18n/config";
import { deleteService, saveService, saveSettings, type ServiceInput } from "@/lib/actions/settings";
import type { DocTemplate, Service } from "@/lib/db/types";
import { money } from "@/lib/format";
import { Badge, Button, Field, Input, Textarea, inputClass } from "@/components/ui/kit";
import { Dialog } from "@/components/ui/dialog";
import { Popover } from "@/components/ui/popover";
import { useToast } from "@/components/ui/toast";

type Row = { service: Service; leads: number; projects: number; won: number };
type SV = Dictionary["sv"];
const kinds = ["quote", "contract", "minutes", "handover", "other"] as const;

export function ServicesView({ lang, rows, templates, t }: { lang: string; rows: Row[]; templates: DocTemplate[]; t: { sv: SV } }) {
  const { sv } = t;
  const toast = useToast();
  const [, start] = useTransition();
  const [q, setQ] = useState("");
  const [showHidden, setShowHidden] = useState(false);
  const [form, setForm] = useState<Service | null | "new">(null);
  const [confirm, setConfirm] = useState<Service | null>(null);

  const list = useMemo(() => {
    const n = q.trim().toLowerCase();
    return rows.filter((r) => (showHidden || r.service.active) && (!n || `${r.service.name} ${r.service.description}`.toLowerCase().includes(n)));
  }, [rows, q, showHidden]);

  const toggle = (s: Service) => start(async () => { await saveService(s.id, { ...s, active: !s.active }); toast(sv.saved); });

  return (
    <main className="p-6 flex flex-col gap-6 min-w-0">
      <div className="flex items-center justify-between gap-3 flex-wrap">
        <div className="flex items-center gap-4">
          <div className="relative w-72">
            <Search className="w-4 h-4 text-slate-gray absolute start-3 top-1/2 -translate-y-1/2" />
            <input type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder={sv.search} className="w-full ps-9 pe-3 py-2 rounded border border-border-subtle bg-surface text-body-sm focus:outline-none focus:ring-2 focus:ring-electric-blue" />
          </div>
          <label className="flex items-center gap-2 text-body-sm text-slate-gray"><input type="checkbox" checked={showHidden} onChange={(e) => setShowHidden(e.target.checked)} className="rounded border-border-strong" />{sv.showHidden}</label>
        </div>
        <Button onClick={() => setForm("new")}><Plus className="w-4 h-4" />{sv.add}</Button>
      </div>

      {list.length === 0 && <p className="text-body-sm text-slate-gray text-center py-10">{sv.empty}</p>}
      <section className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
        {list.map(({ service: s, leads, projects, won }) => (
          <article key={s.id} className={`bg-surface border border-border-subtle rounded-md p-5 flex flex-col gap-3 ${s.active ? "" : "opacity-60"}`}>
            <header className="flex items-start justify-between gap-2">
              <div className="min-w-0">
                <h3 className="font-headline text-headline-sm">{s.name}</h3>
                <div className="flex items-center gap-1.5 mt-1">
                  {s.recurring && <Badge tone="cyan"><Repeat className="w-3 h-3" />{sv.recurringBadge}</Badge>}
                  {!s.active && <Badge tone="gray">{sv.inactive}</Badge>}
                </div>
              </div>
              <Popover align="end" panelClassName="w-40 p-1.5" trigger={() => <button type="button" aria-label={sv.edit} className="w-8 h-8 rounded flex items-center justify-center text-slate-gray hover:bg-surface-subtle"><MoreHorizontal className="w-4 h-4" /></button>}>
                {(close) => (
                  <div className="flex flex-col">
                    <button type="button" onClick={() => { close(); setForm(s); }} className="px-3 py-2 rounded hover:bg-surface-subtle text-start text-body-sm">{sv.edit}</button>
                    <button type="button" onClick={() => { close(); toggle(s); }} className="px-3 py-2 rounded hover:bg-surface-subtle text-start text-body-sm inline-flex items-center gap-2">{s.active ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}{s.active ? sv.hide : sv.show}</button>
                    <button type="button" onClick={() => { close(); setConfirm(s); }} className="px-3 py-2 rounded hover:bg-danger-container text-start text-body-sm text-danger-text">{sv.delete}</button>
                  </div>
                )}
              </Popover>
            </header>
            <p className="text-body-sm text-slate-gray line-clamp-2">{s.description}</p>
            <div className="flex items-baseline justify-between">
              <p className="font-metric text-metric-md tabular-nums">{fill(sv.from, { price: money(s.priceFrom, lang) })}{s.recurring && <span className="text-body-sm text-slate-gray"> {sv.perMonth}</span>}</p>
              <p className="text-label-sm text-slate-gray">{fill(sv.days, { count: s.durationDays })}</p>
            </div>
            <ol className="flex flex-wrap gap-1.5">
              {s.phases.map((p, i) => <li key={i} className="text-label-sm px-2 py-0.5 rounded-full bg-surface-subtle border border-border-subtle"><span className="font-mono text-slate-gray me-1">{i + 1}</span>{p}</li>)}
            </ol>
            <footer className="mt-auto pt-3 border-t border-border-subtle flex items-center justify-between text-label-sm text-slate-gray">
              <span>{fill(sv.usage, { leads, projects })}</span>
              <span>{sv.revenue}: <span className="font-mono text-midnight-navy">{money(won, lang)}</span></span>
            </footer>
          </article>
        ))}
      </section>

      <Templates templates={templates} sv={sv} />

      <Dialog open={form !== null} onClose={() => setForm(null)} side="end" title={form && form !== "new" ? sv.editTitle : sv.newTitle} closeLabel={sv.cancel}>
        {form !== null && <ServiceForm key={form === "new" ? "new" : form.id} service={form === "new" ? null : form} sv={sv} onClose={() => setForm(null)} />}
      </Dialog>
      <Dialog open={!!confirm} onClose={() => setConfirm(null)} size="sm" title={sv.delete} closeLabel={sv.cancel}
        footer={<><Button variant="secondary" onClick={() => setConfirm(null)}>{sv.cancel}</Button><Button variant="danger" onClick={() => { const id = confirm!.id; setConfirm(null); start(async () => { const r = await deleteService(id); toast(r.data.result === "archived" ? sv.archived : sv.deleted, r.data.result === "archived" ? "info" : "success"); }); }}>{sv.delete}</Button></>}>
        <p className="text-body-sm text-slate-gray">{sv.confirmDelete}</p>
      </Dialog>
    </main>
  );
}

function ServiceForm({ service, sv, onClose }: { service: Service | null; sv: SV; onClose: () => void }) {
  const toast = useToast();
  const [pending, start] = useTransition();
  const [v, setV] = useState<ServiceInput>(service ?? { name: "", description: "", priceFrom: 0, durationDays: 14, recurring: false, active: true, phases: ["Discovery", "Build", "Testing", "Live"] });
  const [error, setError] = useState("");
  const set = (patch: Partial<ServiceInput>) => setV((x) => ({ ...x, ...patch }));
  return (
    <form noValidate className="flex flex-col gap-4" onSubmit={(e) => {
      e.preventDefault();
      if (!v.name.trim()) return setError(sv.nameRequired);
      start(async () => { await saveService(service?.id ?? null, v); toast(sv.saved); onClose(); });
    }}>
      <Field label={`${sv.name} *`} error={error}><Input value={v.name} onChange={(e) => { set({ name: e.target.value }); setError(""); }} aria-invalid={!!error} autoFocus /></Field>
      <Field label={sv.description}><Textarea rows={3} value={v.description} onChange={(e) => set({ description: e.target.value })} /></Field>
      <div className="grid grid-cols-2 gap-4">
        <Field label={sv.priceFrom}><Input type="number" min={0} step={500} value={v.priceFrom} onChange={(e) => set({ priceFrom: Number(e.target.value) })} dir="ltr" className="font-mono" /></Field>
        <Field label={sv.duration}><Input type="number" min={1} value={v.durationDays} onChange={(e) => set({ durationDays: Number(e.target.value) })} dir="ltr" className="font-mono" /></Field>
      </div>
      <label className="flex items-center gap-2 text-body-sm"><input type="checkbox" checked={v.recurring} onChange={(e) => set({ recurring: e.target.checked })} className="rounded border-border-strong" />{sv.recurring}</label>
      <label className="flex items-start gap-2 text-body-sm"><input type="checkbox" checked={v.active} onChange={(e) => set({ active: e.target.checked })} className="mt-0.5 rounded border-border-strong" /><span>{sv.active}<span className="block text-label-sm text-slate-gray">{sv.activeHint}</span></span></label>
      <Field label={sv.phases} hint={sv.phasesHint}>
        <ol className="flex flex-col gap-2">
          {v.phases.map((p, i) => (
            <li key={i} className="flex items-center gap-2">
              <GripVertical className="w-4 h-4 text-slate-gray" />
              <span className="font-mono text-label-sm text-slate-gray w-4">{i + 1}</span>
              <input aria-label={`${sv.phase} ${i + 1}`} value={p} onChange={(e) => set({ phases: v.phases.map((x, j) => (j === i ? e.target.value : x)) })} className={inputClass} />
              <button type="button" aria-label={sv.remove} onClick={() => set({ phases: v.phases.filter((_, j) => j !== i) })} className="w-8 h-8 shrink-0 rounded flex items-center justify-center text-slate-gray hover:text-danger hover:bg-danger-container"><X className="w-4 h-4" /></button>
            </li>
          ))}
        </ol>
      </Field>
      <button type="button" onClick={() => set({ phases: [...v.phases, ""] })} className="self-start -mt-2 inline-flex items-center gap-1.5 font-label text-label-sm text-electric-blue-text hover:underline"><Plus className="w-4 h-4" />{sv.addPhase}</button>
      <div className="flex justify-end gap-2 pt-4 border-t border-border-subtle">
        <Button variant="secondary" onClick={onClose}>{sv.cancel}</Button>
        <Button type="submit" loading={pending}>{sv.save}</Button>
      </div>
    </form>
  );
}

function Templates({ templates, sv }: { templates: DocTemplate[]; sv: SV }) {
  const toast = useToast();
  const [pending, start] = useTransition();
  const [list, setList] = useState(templates);
  const [adding, setAdding] = useState(false);
  const [name, setName] = useState("");
  const [url, setUrl] = useState("");
  const [kind, setKind] = useState<DocTemplate["kind"]>("quote");
  const persist = (next: DocTemplate[]) => { setList(next); start(async () => { const r = await saveSettings({ templates: next }); if (r.ok) toast(sv.templateSaved); else { setList(list); toast(r.error === "forbidden" ? sv.onlyAdmin : sv.templateInvalid, "error"); } }); };
  const copyUrl = (u: string) => u.replace(/\/(edit|view).*$/, "") + "/copy";

  return (
    <section className="bg-surface border border-border-subtle rounded-md p-5">
      <header className="flex items-start justify-between gap-3 mb-4">
        <div><h3 className="font-headline text-headline-sm">{sv.templates}</h3><p className="text-body-sm text-slate-gray">{sv.templatesHint}</p></div>
        <Button variant="secondary" size="sm" onClick={() => setAdding(true)}><Plus className="w-3.5 h-3.5" />{sv.addTemplate}</Button>
      </header>
      <ul className="grid grid-cols-1 md:grid-cols-2 gap-3">
        {list.map((x) => (
          <li key={x.id} className="flex items-center gap-3 p-3 rounded border border-border-subtle">
            <span className="w-9 h-9 rounded bg-electric-blue-container text-electric-blue-text flex items-center justify-center"><FileText className="w-4 h-4" /></span>
            <div className="flex-1 min-w-0"><p className="font-label text-label-lg truncate">{x.name}</p><p className="text-label-sm text-slate-gray">{sv[`kind_${x.kind}` as keyof SV]}</p></div>
            <a href={x.url} target="_blank" rel="noreferrer" title={sv.open} aria-label={sv.open} className="w-8 h-8 rounded flex items-center justify-center text-slate-gray hover:bg-surface-subtle"><ExternalLink className="w-4 h-4" /></a>
            <a href={copyUrl(x.url)} target="_blank" rel="noreferrer" title={sv.makeCopy} aria-label={sv.makeCopy} className="w-8 h-8 rounded flex items-center justify-center text-slate-gray hover:bg-surface-subtle"><Copy className="w-4 h-4" /></a>
            <button type="button" title={sv.remove} aria-label={sv.remove} disabled={pending} onClick={() => persist(list.filter((y) => y.id !== x.id))} className="w-8 h-8 rounded flex items-center justify-center text-slate-gray hover:text-danger hover:bg-danger-container"><Trash2 className="w-4 h-4" /></button>
          </li>
        ))}
      </ul>
      {adding && (
        <form className="mt-4 grid grid-cols-1 md:grid-cols-[1fr_160px_1.4fr_auto] gap-3 items-end" onSubmit={(e) => { e.preventDefault(); if (!name.trim() || !url.trim()) return; persist([...list, { id: "", name, kind, url }]); setName(""); setUrl(""); setAdding(false); }}>
          <Field label={sv.templateName}><Input value={name} onChange={(e) => setName(e.target.value)} autoFocus /></Field>
          <Field label={sv.kind}><select value={kind} onChange={(e) => setKind(e.target.value as DocTemplate["kind"])} className={inputClass}>{kinds.map((k) => <option key={k} value={k}>{sv[`kind_${k}` as keyof SV]}</option>)}</select></Field>
          <Field label={sv.templateUrl}><Input value={url} onChange={(e) => setUrl(e.target.value)} dir="ltr" placeholder="https://docs.google.com/document/d/..." /></Field>
          <div className="flex gap-2"><Button variant="ghost" onClick={() => setAdding(false)}>{sv.cancel}</Button><Button type="submit">{sv.save}</Button></div>
        </form>
      )}
    </section>
  );
}
