"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useMemo, useOptimistic, useState, useTransition } from "react";
import { AlertTriangle, CheckSquare, Columns3, FolderKanban, List, Plus, Search } from "lucide-react";
import type { Dictionary } from "@/i18n/dictionaries";
import { updateProject } from "@/lib/actions/clients";
import { projectStages, type Project, type ProjectStage, type User } from "@/lib/db/types";
import { dateLong, money, pct, relative } from "@/lib/format";
import { label } from "@/lib/labels";
import { projectTone } from "@/lib/tones";
import { Avatar, Badge, Button, Empty, Progress } from "@/components/ui/kit";
import { useToast } from "@/components/ui/toast";
import { ProjectFormDialog, type ProjectOptions } from "@/components/forms/project-form";

type Row = { project: Project; client: string; service: string; owner?: User; openTasks: number; flowError: boolean };
type T = { pj: Dictionary["pj"]; enums: Dictionary["enums"] };

export function ProjectsView({ lang, now, me, rows, options, t }: { lang: string; now: number; me: string; rows: Row[]; options: ProjectOptions; t: T }) {
  const { pj, enums } = t;
  const router = useRouter();
  const params = useSearchParams();
  const toast = useToast();
  const [, start] = useTransition();
  const [view, setView] = useState<"board" | "list">("board");
  const [q, setQ] = useState("");
  const [open, setOpen] = useState(params.get("new") === "1");
  const [over, setOver] = useState<ProjectStage | null>(null);
  const [items, move] = useOptimistic(rows, (all, m: { id: string; stage: ProjectStage }) => all.map((r) => (r.project.id === m.id ? { ...r, project: { ...r.project, stage: m.stage } } : r)));

  const list = useMemo(() => {
    const n = q.trim().toLowerCase();
    return items.filter((r) => !n || `${r.project.name} ${r.client} ${r.service}`.toLowerCase().includes(n));
  }, [items, q]);

  const drop = (id: string, stage: ProjectStage) =>
    start(async () => {
      move({ id, stage });
      await updateProject(id, { stage, ...(stage === "live" || stage === "support" ? { progress: 100 } : {}) });
      toast(pj.stageChanged);
    });

  const card = (r: Row) => {
    const done = r.project.stage === "live" || r.project.stage === "support";
    const late = new Date(r.project.dueDate).getTime() < now && !done;
    return (
      <Link href={`/${lang}/admin/projects/${r.project.id}`} className="block bg-surface border border-border-subtle rounded p-3 hover:border-border-strong hover:shadow-sm transition group"
        draggable onDragStart={(e) => e.dataTransfer.setData("text/plain", r.project.id)}>
        <p className="text-label-sm text-slate-gray truncate">{r.client}</p>
        <p className="font-label text-label-lg truncate group-hover:text-electric-blue-text">{r.project.name}</p>
        <div className="my-2.5"><Progress value={r.project.progress} tone={late ? "red" : "blue"} /></div>
        <div className="flex items-center justify-between text-label-sm text-slate-gray">
          <span className="flex items-center gap-2">
            <span className="tabular-nums">{pct(r.project.progress)}</span>
            <span className="inline-flex items-center gap-1"><CheckSquare className="w-3.5 h-3.5" />{r.openTasks}</span>
            {r.flowError && <AlertTriangle className="w-3.5 h-3.5 text-danger" aria-label="n8n" />}
          </span>
          <span className="flex items-center gap-1.5">
            {!done && <span className={`whitespace-nowrap ${late ? "text-danger-text" : ""}`}>{late ? pj.late : relative(r.project.dueDate, lang, now)}</span>}
            {r.owner && <Avatar initials={r.owner.initials} className="w-6 h-6" />}
          </span>
        </div>
      </Link>
    );
  };

  return (
    <main className="p-6 flex flex-col gap-4 min-w-0">
      <div className="flex items-center justify-between gap-3 flex-wrap">
        <div className="relative w-72">
          <Search className="w-4 h-4 text-slate-gray absolute start-3 top-1/2 -translate-y-1/2" strokeWidth={2} />
          <input type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder={pj.search} className="w-full ps-9 pe-3 py-2 rounded border border-border-subtle bg-surface text-body-sm focus:outline-none focus:ring-2 focus:ring-electric-blue" />
        </div>
        <div className="flex items-center gap-2">
          <div className="inline-flex p-1 rounded bg-surface border border-border-subtle">
            {(["board", "list"] as const).map((v) => (
              <button key={v} type="button" onClick={() => setView(v)} className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-sm font-label text-label-sm ${view === v ? "bg-electric-blue-container text-electric-blue-text" : "text-slate-gray hover:text-midnight-navy"}`}>
                {v === "board" ? <Columns3 className="w-3.5 h-3.5" /> : <List className="w-3.5 h-3.5" />}{pj[v]}
              </button>
            ))}
          </div>
          <Button onClick={() => setOpen(true)}><Plus className="w-4 h-4" strokeWidth={2} />{pj.add}</Button>
        </div>
      </div>

      {list.length === 0 ? (
        <div className="bg-surface border border-border-subtle rounded-md"><Empty icon={<FolderKanban className="w-6 h-6" />} title={pj.emptyTitle} text={pj.emptyText} /></div>
      ) : view === "board" ? (
        <div className="overflow-x-auto pb-4"><div className="grid grid-cols-5 gap-3 items-start min-w-[1000px]">
          {projectStages.map((stage) => {
            const cards = list.filter((r) => r.project.stage === stage);
            return (
              <section key={stage} aria-label={label(enums, "proj", stage)}
                onDragOver={(e) => { e.preventDefault(); setOver(stage); }} onDragLeave={() => setOver(null)}
                onDrop={(e) => { e.preventDefault(); setOver(null); const id = e.dataTransfer.getData("text/plain"); if (id && items.find((r) => r.project.id === id)?.project.stage !== stage) drop(id, stage); }}
                className={`min-w-0 rounded-md border p-2 flex flex-col gap-2 min-h-40 transition-colors ${over === stage ? "bg-electric-blue-container border-electric-blue" : "bg-surface-subtle border-border-subtle"}`}>
                <header className="flex items-center justify-between px-1 pt-1">
                  <Badge tone={projectTone[stage]}>{label(enums, "proj", stage)}</Badge>
                  <span className="font-mono text-label-sm text-slate-gray">{cards.length} · {money(cards.reduce((s, r) => s + r.project.value, 0), lang)}</span>
                </header>
                {cards.map((r) => <div key={r.project.id}>{card(r)}</div>)}
              </section>
            );
          })}
        </div></div>
      ) : (
        <div className="bg-surface border border-border-subtle rounded-md overflow-x-auto">
          <table className="w-full text-body-sm">
            <thead className="bg-surface-subtle border-b border-border-subtle">
              <tr>{[pj.name, pj.client, pj.stage, pj.progress, pj.owner, pj.due, pj.value].map((h, i) => <th key={h} className={`px-4 py-3 font-label text-label-sm text-slate-gray ${i === 6 ? "text-end" : "text-start"}`}>{h}</th>)}</tr>
            </thead>
            <tbody className="divide-y divide-border-subtle">
              {list.map((r) => (
                <tr key={r.project.id} className="hover:bg-surface-subtle cursor-pointer" onClick={() => router.push(`/${lang}/admin/projects/${r.project.id}`)}>
                  <td className="px-4 py-3 font-medium">{r.project.name}<span className="block text-label-sm text-slate-gray font-normal">{r.service}</span></td>
                  <td className="px-4 py-3">{r.client}</td>
                  <td className="px-4 py-3"><Badge tone={projectTone[r.project.stage]}>{label(enums, "proj", r.project.stage)}</Badge></td>
                  <td className="px-4 py-3 w-40"><Progress value={r.project.progress} /><span className="text-label-sm text-slate-gray">{pct(r.project.progress)}</span></td>
                  <td className="px-4 py-3">{r.owner && <span className="inline-flex items-center gap-2"><Avatar initials={r.owner.initials} className="w-6 h-6" />{r.owner.name}</span>}</td>
                  <td className="px-4 py-3 whitespace-nowrap">{dateLong(r.project.dueDate, lang)}</td>
                  <td className="px-4 py-3 text-end font-mono tabular-nums whitespace-nowrap">{money(r.project.value, lang)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <ProjectFormDialog open={open} onClose={() => { setOpen(false); if (params.get("new")) router.replace(`/${lang}/admin/projects`); }} options={options} t={t} me={me} defaultClientId={params.get("client") ?? undefined}
        onSaved={(id) => router.push(`/${lang}/admin/projects/${id}`)} />
    </main>
  );
}
