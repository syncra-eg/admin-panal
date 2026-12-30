"use client";

import { useState, useTransition } from "react";
import { ArrowDown, ArrowUp, Eye, EyeOff, Globe, Pencil, Plus, Trash2 } from "lucide-react";
import type { Dictionary } from "@/i18n/dictionaries";
import { fill } from "@/i18n/config";
import { deleteWebsiteProject, reorderWebsiteProjects, saveWebsiteProject, type WebsiteProjectInput } from "@/lib/actions/website";
import { websiteServices, type WebsiteProject, type WebsiteProjectText } from "@/lib/db/types";
import { Badge, Button, Empty, Field, Input, Textarea } from "@/components/ui/kit";
import { Dialog } from "@/components/ui/dialog";
import { useToast } from "@/components/ui/toast";

type Web = Dictionary["web"];
const locales = ["en", "ar"] as const;
type ProjectLocale = (typeof locales)[number];
const serviceLabel = (web: Web, slug: string) => (web as Record<string, string>)[slug] ?? slug;

export function WebsiteProjectsView({ lang, projects, web }: { lang: string; projects: WebsiteProject[]; web: Web }) {
  const toast = useToast();
  const [pending, start] = useTransition();
  const [form, setForm] = useState<WebsiteProject | "new" | null>(null);
  const [confirm, setConfirm] = useState<WebsiteProject | null>(null);
  const text = (p: WebsiteProject) => p[lang === "ar" ? "ar" : "en"];

  const move = (index: number, by: 1 | -1) => {
    const ids = projects.map((p) => p.id);
    [ids[index], ids[index + by]] = [ids[index + by], ids[index]];
    start(() => reorderWebsiteProjects(ids));
  };
  const toggle = ({ slug, services, published, en, ar, id }: WebsiteProject) =>
    start(async () => {
      const r = await saveWebsiteProject(id, { slug, services, en, ar, published: !published });
      toast(r.ok ? web.saved : web.notSaved, r.ok ? "success" : "error");
    });
  const remove = (p: WebsiteProject) => {
    setConfirm(null);
    start(async () => { await deleteWebsiteProject(p.id); toast(web.deleted); });
  };

  const iconButton = "w-8 h-8 rounded flex items-center justify-center text-slate-gray hover:bg-surface-subtle hover:text-midnight-navy disabled:opacity-40 disabled:pointer-events-none";
  return (
    <main className="p-6 flex flex-col gap-5 min-w-0">
      <div className="flex items-center justify-between gap-3 flex-wrap">
        <p className="text-body-sm text-slate-gray">{web.projHint}</p>
        <Button onClick={() => setForm("new")}><Plus className="w-4 h-4" aria-hidden="true" />{web.add}</Button>
      </div>

      {projects.length === 0 && <Empty icon={<Globe className="w-5 h-5" />} title={web.projEmpty} />}
      <ol className="flex flex-col gap-3">
        {projects.map((p, i) => (
          <li key={p.id} className="bg-surface border border-border-subtle rounded-md p-4 flex items-start gap-4">
            <span className="font-mono text-label-sm text-slate-gray w-5 pt-1 text-center">{i + 1}</span>
            <div className={`flex-1 min-w-0 flex flex-col gap-2 ${p.published ? "" : "opacity-60"}`}>
              <div className="flex items-center gap-2 flex-wrap">
                <h3 className="font-headline text-title-md">{text(p).title}</h3>
                <Badge tone={p.published ? "green" : "gray"}>{p.published ? web.published : web.hidden}</Badge>
              </div>
              <p className="text-body-sm text-slate-gray">{text(p).summary}</p>
              <div className="flex items-center gap-1.5 flex-wrap">
                {p.services.map((s) => <Badge key={s} tone="blue">{serviceLabel(web, s)}</Badge>)}
                <span dir="ltr" className="font-mono text-label-sm text-slate-gray">/work/{p.slug}</span>
              </div>
            </div>
            <div className="flex items-center gap-0.5 shrink-0">
              <button type="button" disabled={pending || i === 0} onClick={() => move(i, -1)} title={web.moveUp} aria-label={`${web.moveUp}: ${text(p).title}`} className={iconButton}><ArrowUp className="w-4 h-4" /></button>
              <button type="button" disabled={pending || i === projects.length - 1} onClick={() => move(i, 1)} title={web.moveDown} aria-label={`${web.moveDown}: ${text(p).title}`} className={iconButton}><ArrowDown className="w-4 h-4" /></button>
              <button type="button" disabled={pending} onClick={() => toggle(p)} title={p.published ? web.hide : web.publish} aria-label={`${p.published ? web.hide : web.publish}: ${text(p).title}`} className={iconButton}>{p.published ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}</button>
              <button type="button" onClick={() => setForm(p)} title={web.edit} aria-label={`${web.edit}: ${text(p).title}`} className={iconButton}><Pencil className="w-4 h-4" /></button>
              <button type="button" disabled={pending} onClick={() => setConfirm(p)} title={web.delete} aria-label={`${web.delete}: ${text(p).title}`} className={`${iconButton} hover:text-danger hover:bg-danger-container`}><Trash2 className="w-4 h-4" /></button>
            </div>
          </li>
        ))}
      </ol>

      <Dialog open={form !== null} onClose={() => setForm(null)} side="end" size="xl" title={form === "new" ? web.newTitle : web.editTitle} closeLabel={web.cancel}>
        {form !== null && <ProjectForm key={form === "new" ? "new" : form.id} project={form === "new" ? null : form} web={web} onClose={() => setForm(null)} />}
      </Dialog>
      <Dialog open={!!confirm} onClose={() => setConfirm(null)} size="sm" title={web.delete} closeLabel={web.cancel}
        footer={<><Button variant="secondary" onClick={() => setConfirm(null)}>{web.cancel}</Button><Button variant="danger" onClick={() => remove(confirm!)}>{web.delete}</Button></>}>
        {confirm && <p className="text-body-sm text-slate-gray">{fill(web.confirmDelete, { name: text(confirm).title })}</p>}
      </Dialog>
    </main>
  );
}

const emptyText: WebsiteProjectText = { title: "", summary: "", problem: "", solution: "", outcome: "", capabilities: [] };
const toSlug = (title: string) => title.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 120);

function ProjectForm({ project, web, onClose }: { project: WebsiteProject | null; web: Web; onClose: () => void }) {
  const toast = useToast();
  const [pending, start] = useTransition();
  const [v, setV] = useState<WebsiteProjectInput>(project ?? { slug: "", services: [], published: false, en: emptyText, ar: emptyText });
  // Until someone types an address, a new project takes it from the English title
  const [ownSlug, setOwnSlug] = useState(!!project);
  const [error, setError] = useState<"required" | "slugError" | "notSaved" | "onlyAdmin" | null>(null);

  const setText = (locale: ProjectLocale, patch: Partial<WebsiteProjectText>) => {
    setError(null);
    setV((x) => ({ ...x, [locale]: { ...x[locale], ...patch }, ...(locale === "en" && patch.title !== undefined && !ownSlug ? { slug: toSlug(patch.title) } : {}) }));
  };

  const submit = () => {
    const clean = (x: WebsiteProjectText): WebsiteProjectText => ({
      title: x.title.trim(), summary: x.summary.trim(), problem: x.problem.trim(), solution: x.solution.trim(), outcome: x.outcome.trim(),
      capabilities: x.capabilities.map((c) => c.trim()).filter(Boolean),
    });
    const input: WebsiteProjectInput = { slug: v.slug.trim(), services: v.services, published: v.published, en: clean(v.en), ar: clean(v.ar) };
    const complete = locales.every((l) => Object.values(input[l]).every((x) => x.length > 0));
    if (!complete || !input.slug) return setError("required");
    start(async () => {
      const r = await saveWebsiteProject(project?.id ?? null, input);
      if (!r.ok) return setError(r.error === "slug" ? "slugError" : r.error === "forbidden" ? "onlyAdmin" : "notSaved");
      toast(web.saved);
      onClose();
    });
  };

  return (
    <form noValidate className="flex flex-col gap-5" onSubmit={(e) => { e.preventDefault(); submit(); }}>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {locales.map((l) => {
          const dir = l === "ar" ? "rtl" : "ltr";
          return (
            <fieldset key={l} className="flex flex-col gap-4 min-w-0">
              <legend className="font-headline text-title-md mb-3">{l === "ar" ? web.arabic : web.english}</legend>
              <Field label={`${web.title} *`}><Input dir={dir} lang={l} maxLength={150} value={v[l].title} onChange={(e) => setText(l, { title: e.target.value })} /></Field>
              <Field label={`${web.summary} *`}><Textarea dir={dir} lang={l} rows={2} maxLength={500} value={v[l].summary} onChange={(e) => setText(l, { summary: e.target.value })} /></Field>
              <Field label={`${web.problem} *`}><Textarea dir={dir} lang={l} rows={3} maxLength={3000} value={v[l].problem} onChange={(e) => setText(l, { problem: e.target.value })} /></Field>
              <Field label={`${web.solution} *`}><Textarea dir={dir} lang={l} rows={3} maxLength={3000} value={v[l].solution} onChange={(e) => setText(l, { solution: e.target.value })} /></Field>
              <Field label={`${web.outcome} *`}><Textarea dir={dir} lang={l} rows={2} maxLength={3000} value={v[l].outcome} onChange={(e) => setText(l, { outcome: e.target.value })} /></Field>
              <Field label={`${web.capabilities} *`} hint={web.capabilitiesHint}><Textarea dir={dir} lang={l} rows={5} value={v[l].capabilities.join("\n")} onChange={(e) => setText(l, { capabilities: e.target.value.split("\n") })} /></Field>
            </fieldset>
          );
        })}
      </div>

      <Field label={`${web.slug} *`} hint={web.slugHint}>
        <Input dir="ltr" className="font-mono" maxLength={120} value={v.slug} aria-invalid={error === "slugError"} onChange={(e) => { setOwnSlug(true); setError(null); setV((x) => ({ ...x, slug: e.target.value })); }} />
      </Field>
      <fieldset>
        <legend className="font-label text-label-lg mb-2">{web.services}</legend>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-2">
          {websiteServices.map((s) => (
            <label key={s} className="flex items-center gap-2 text-body-sm">
              <input type="checkbox" checked={v.services.includes(s)} onChange={(e) => setV((x) => ({ ...x, services: e.target.checked ? [...x.services, s] : x.services.filter((y) => y !== s) }))} className="rounded border-border-strong" />
              {serviceLabel(web, s)}
            </label>
          ))}
        </div>
      </fieldset>
      <label className="flex items-center gap-2 text-body-sm"><input type="checkbox" checked={v.published} onChange={(e) => setV((x) => ({ ...x, published: e.target.checked }))} className="rounded border-border-strong" />{web.publishNow}</label>

      {error && <p role="alert" className="text-body-sm text-danger-text">{web[error]}</p>}
      <div className="flex justify-end gap-2 pt-4 border-t border-border-subtle">
        <Button variant="secondary" onClick={onClose}>{web.cancel}</Button>
        <Button type="submit" loading={pending}>{web.save}</Button>
      </div>
    </form>
  );
}
