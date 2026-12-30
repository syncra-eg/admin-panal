"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useOptimistic, useState, useTransition } from "react";
import { Calendar, ExternalLink, FolderOpen, Pause, Pencil, Play, Plus, Receipt, Trash2, Workflow } from "lucide-react";
import type { Dictionary } from "@/i18n/dictionaries";
import { fill } from "@/i18n/config";
import { addAutomation, addProjectNote, deleteProject, setAutomationStatus, updateProject } from "@/lib/actions/clients";
import { createTask, setTaskStatus } from "@/lib/actions/tasks";
import { projectStages, taskStatuses, type Activity, type Client, type Project, type ProjectStage, type Task, type TaskStatus } from "@/lib/db/types";
import { date, dateLong, money, pct, relative } from "@/lib/format";
import { activityText, label } from "@/lib/labels";
import { flowTone, invoiceTone, priorityTone } from "@/lib/tones";
import { Avatar, Badge, Button, Card, Progress, Select } from "@/components/ui/kit";
import { Dialog } from "@/components/ui/dialog";
import { useToast } from "@/components/ui/toast";
import { ProjectFormDialog, type ProjectOptions } from "@/components/forms/project-form";
import { TaskFormDialog, type TaskOptions } from "@/components/forms/task-form";

type T = { pj: Dictionary["pj"]; tk: Dictionary["tk"]; enums: Dictionary["enums"]; lp: Dictionary["lp"] };
type UserLite = { id: string; name: string; initials: string };
type Finance = { invoiced: number; collected: number; invoices: { id: string; number: string; total: number; status: string }[] };

export function ProjectDetail({
  lang, now, me, project, client, service, tasks, notes, users, finance, projectOptions, taskOptions, t,
}: {
  lang: string; now: number; me: string; project: Project; client: Client | null; service: string; tasks: Task[]; notes: Activity[];
  users: UserLite[]; finance: Finance; projectOptions: ProjectOptions; taskOptions: TaskOptions; t: T;
}) {
  const { pj, enums } = t;
  const router = useRouter();
  const toast = useToast();
  const [pending, start] = useTransition();
  const [edit, setEdit] = useState(false);
  const [confirm, setConfirm] = useState(false);
  const [taskOpen, setTaskOpen] = useState<Task | null | "new">(null);
  const [newTask, setNewTask] = useState("");
  const [flow, setFlow] = useState("");
  const [note, setNote] = useState("");
  const [over, setOver] = useState<TaskStatus | null>(null);
  const [list, moveTask] = useOptimistic(tasks, (all, m: { id: string; status: TaskStatus }) => all.map((x) => (x.id === m.id ? { ...x, status: m.status } : x)));
  const userById = new Map(users.map((u) => [u.id, u]));
  const owner = userById.get(project.ownerId);
  const late = new Date(project.dueDate).getTime() < now && project.stage !== "live" && project.stage !== "support";
  const base = `/${lang}/admin`;

  const setTask = (id: string, status: TaskStatus) => start(async () => { moveTask({ id, status }); await setTaskStatus(id, status); });

  return (
    <main className="p-6 flex flex-col gap-6">
      <section className="bg-surface border border-border-subtle rounded-md p-5 flex flex-col gap-4">
        <div className="flex items-start justify-between gap-4 flex-wrap">
          <div>
            {client && <Link href={`${base}/clients/${client.id}`} className="text-body-sm text-electric-blue-text hover:underline">{client.name}</Link>}
            <h2 className="font-headline text-headline-lg">{project.name}</h2>
            <p className="text-body-sm text-slate-gray flex flex-wrap items-center gap-x-4 gap-y-1 mt-1">
              {service && <span>{service}</span>}
              <span className="inline-flex items-center gap-1"><Calendar className="w-3.5 h-3.5" />{dateLong(project.startDate, lang)} → <span className={late ? "text-danger-text font-medium" : ""}>{dateLong(project.dueDate, lang)}</span></span>
              {owner && <span className="inline-flex items-center gap-1.5"><Avatar initials={owner.initials} className="w-5 h-5 text-[9px]" />{owner.name}</span>}
            </p>
          </div>
          <div className="flex items-center gap-2">
            <label className="flex items-center gap-2 text-label-sm text-slate-gray">
              {pj.moveStage}
              <Select value={project.stage} onChange={(e) => start(async () => { await updateProject(project.id, { stage: e.target.value as ProjectStage }); toast(pj.stageChanged); })} className="w-40">
                {projectStages.map((s) => <option key={s} value={s}>{label(enums, "proj", s)}</option>)}
              </Select>
            </label>
            <Button variant="secondary" onClick={() => setEdit(true)}><Pencil className="w-4 h-4 text-slate-gray" />{pj.edit}</Button>
            <Button variant="danger-ghost" onClick={() => setConfirm(true)} aria-label={pj.delete} title={pj.delete}><Trash2 className="w-4 h-4" /></Button>
          </div>
        </div>
        <ol className="grid grid-cols-5 gap-1.5">
          {projectStages.map((s, i) => (
            <li key={s}>
              <span className={`block h-1.5 rounded-full ${i <= projectStages.indexOf(project.stage) ? "bg-electric-blue" : "bg-surface-subtle"}`} />
              <span className={`block mt-1.5 text-label-sm ${s === project.stage ? "text-midnight-navy font-semibold" : "text-slate-gray"}`}>{label(enums, "proj", s)}</span>
            </li>
          ))}
        </ol>
        <div className="flex items-center gap-3">
          <div className="flex-1"><Progress value={project.progress} tone={late ? "red" : "blue"} /></div>
          <span className="font-mono text-label-lg tabular-nums">{pct(project.progress)}</span>
          <span className="text-label-sm text-slate-gray">{pj.progressAuto}</span>
        </div>
      </section>

      <div className="grid grid-cols-12 gap-6 items-start">
        <div className="col-span-12 xl:col-span-8 flex flex-col gap-6">
          <Card title={pj.tasks} action={<Button size="sm" variant="secondary" onClick={() => setTaskOpen("new")}><Plus className="w-3.5 h-3.5" />{t.tk.add}</Button>}>
            <form onSubmit={(e) => { e.preventDefault(); if (!newTask.trim()) return; start(async () => { await createTask({ title: newTask, status: "todo", priority: "medium", assigneeId: me, dueDate: null, projectId: project.id, leadId: null }); setNewTask(""); }); }} className="flex items-center gap-2 mb-4">
              <Plus className="w-4 h-4 text-slate-gray" />
              <input value={newTask} onChange={(e) => setNewTask(e.target.value)} placeholder={pj.addTask} className="flex-1 bg-transparent text-body-sm py-1.5 border-b border-border-subtle focus:border-electric-blue focus:outline-none" />
            </form>
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
              {taskStatuses.map((s) => {
                const col = list.filter((x) => x.status === s);
                return (
                  <section key={s} onDragOver={(e) => { e.preventDefault(); setOver(s); }} onDragLeave={() => setOver(null)}
                    onDrop={(e) => { e.preventDefault(); setOver(null); const id = e.dataTransfer.getData("text/plain"); if (id) setTask(id, s); }}
                    className={`min-w-0 rounded border p-2 flex flex-col gap-2 min-h-32 transition-colors ${over === s ? "bg-electric-blue-container border-electric-blue" : "bg-surface-subtle border-border-subtle"}`}>
                    <p className="flex items-center justify-between px-1 font-label text-label-sm text-slate-gray">{label(enums, "task", s)}<span className="font-mono">{col.length}</span></p>
                    {col.map((x) => {
                      const a = userById.get(x.assigneeId);
                      const overdue = x.dueDate && new Date(x.dueDate).getTime() < now && x.status !== "done";
                      return (
                        <button key={x.id} type="button" draggable onDragStart={(e) => e.dataTransfer.setData("text/plain", x.id)} onClick={() => setTaskOpen(x)}
                          className="w-full min-w-0 whitespace-normal text-start bg-surface border border-border-subtle rounded p-2.5 hover:border-border-strong cursor-grab">
                          <p className={`text-body-sm break-words ${x.status === "done" ? "line-through text-slate-gray" : ""}`}>{x.title}</p>
                          <div className="flex items-center justify-between mt-2">
                            <Badge tone={priorityTone[x.priority]}>{label(enums, "prio", x.priority)}</Badge>
                            <span className="flex items-center gap-1.5">
                              {x.dueDate && <span className={`text-label-sm whitespace-nowrap ${overdue ? "text-danger-text" : "text-slate-gray"}`}>{date(x.dueDate, lang)}</span>}
                              {a && <Avatar initials={a.initials} className="w-5 h-5 text-[9px]" />}
                            </span>
                          </div>
                        </button>
                      );
                    })}
                  </section>
                );
              })}
            </div>
          </Card>

          <Card title={pj.notes}>
            <div className="flex gap-2 mb-4">
              <input value={note} onChange={(e) => setNote(e.target.value)} placeholder={pj.notePlaceholder} className="flex-1 px-3 py-2 rounded border border-border-subtle text-body-sm focus:outline-none focus:ring-2 focus:ring-electric-blue"
                onKeyDown={(e) => { if (e.key === "Enter" && note.trim()) start(async () => { await addProjectNote(project.id, note); setNote(""); }); }} />
              <Button disabled={!note.trim()} loading={pending} onClick={() => start(async () => { await addProjectNote(project.id, note); setNote(""); })}>{pj.post}</Button>
            </div>
            {notes.length === 0 ? <p className="text-body-sm text-slate-gray">{pj.noNotes}</p> : (
              <ol className="flex flex-col gap-3">
                {notes.map((n) => {
                  const who = userById.get(n.userId);
                  return (
                    <li key={n.id} className="flex gap-3">
                      <Avatar initials={who?.initials ?? "?"} />
                      <div><p className="text-body-sm">{n.meta?.event ? activityText(n, enums, lang) : n.text}</p><p className="text-label-sm text-slate-gray">{who?.name} · {relative(n.at, lang, now)}</p></div>
                    </li>
                  );
                })}
              </ol>
            )}
          </Card>
        </div>

        <div className="col-span-12 xl:col-span-4 flex flex-col gap-6">
          <Card title={pj.finance}>
            <dl className="grid grid-cols-2 gap-3 text-body-sm">
              <div><dt className="text-label-sm text-slate-gray">{pj.value}</dt><dd className="font-metric text-metric-md tabular-nums">{money(project.value, lang)}</dd></div>
              <div><dt className="text-label-sm text-slate-gray">{pj.invoiced}</dt><dd className="font-metric text-metric-md tabular-nums">{money(finance.invoiced, lang)}</dd></div>
              <div><dt className="text-label-sm text-slate-gray">{pj.collected}</dt><dd className="font-metric text-metric-md tabular-nums text-success-text">{money(finance.collected, lang)}</dd></div>
              <div><dt className="text-label-sm text-slate-gray">{pj.remaining}</dt><dd className="font-metric text-metric-md tabular-nums">{money(Math.max(0, project.value - finance.invoiced), lang)}</dd></div>
            </dl>
            {finance.invoices.length > 0 && (
              <ul className="mt-4 pt-3 border-t border-border-subtle flex flex-col gap-1.5">
                {finance.invoices.map((i) => (
                  <li key={i.id}><Link href={`${base}/invoices/${i.id}`} className="flex items-center justify-between text-body-sm hover:text-electric-blue-text"><span className="font-mono">{i.number}</span><span className="flex items-center gap-2"><span className="font-mono tabular-nums">{money(i.total, lang)}</span><Badge tone={invoiceTone[i.status]}>{label(enums, "inv", i.status)}</Badge></span></Link></li>
                ))}
              </ul>
            )}
            <Link href={`${base}/invoices?new=1&client=${project.clientId}&project=${project.id}`} className="mt-4 inline-flex items-center gap-1.5 font-label text-label-sm text-electric-blue-text hover:underline"><Receipt className="w-4 h-4" />{pj.invoiceProject}</Link>
          </Card>

          <Card title={pj.automations}>
            {project.automations.length === 0 && <p className="text-body-sm text-slate-gray mb-3">{pj.noFlows}</p>}
            <ul className="flex flex-col gap-2 mb-3">
              {project.automations.map((a) => (
                <li key={a.name} className="flex items-center gap-3 p-2.5 rounded border border-border-subtle">
                  <Workflow className="w-4 h-4 text-royal-violet shrink-0" />
                  <div className="flex-1 min-w-0"><p className="font-mono text-mono-sm truncate" dir="ltr">{a.name}</p><p className="text-label-sm text-slate-gray">{fill(pj.runs, { count: a.runs.toLocaleString("en-US") })}</p></div>
                  <Badge tone={flowTone[a.status]}>{label(enums, "flow", a.status)}</Badge>
                  <button type="button" title={a.status === "paused" ? pj.resume : pj.pause} aria-label={a.status === "paused" ? pj.resume : pj.pause}
                    onClick={() => start(async () => { await setAutomationStatus(project.id, a.name, a.status === "paused" ? "active" : "paused"); })}
                    className="w-7 h-7 rounded flex items-center justify-center text-slate-gray hover:bg-surface-subtle">
                    {a.status === "paused" ? <Play className="w-3.5 h-3.5" /> : <Pause className="w-3.5 h-3.5" />}
                  </button>
                </li>
              ))}
            </ul>
            <form onSubmit={(e) => { e.preventDefault(); if (!flow.trim()) return; start(async () => { await addAutomation(project.id, flow); setFlow(""); }); }} className="flex gap-2">
              <input value={flow} onChange={(e) => setFlow(e.target.value)} placeholder={pj.addFlow} dir="ltr" className="flex-1 min-w-0 px-3 py-1.5 rounded border border-border-subtle text-body-sm font-mono focus:outline-none focus:ring-2 focus:ring-electric-blue" />
              <Button size="sm" variant="secondary" type="submit">{pj.link}</Button>
            </form>
          </Card>

          <Card title={pj.files}>
            {project.driveUrl || client?.driveUrl ? (
              <a href={project.driveUrl || client!.driveUrl} target="_blank" rel="noreferrer" className="flex items-center gap-3 p-3 rounded border border-border-subtle hover:border-electric-blue">
                <FolderOpen className="w-5 h-5 text-warning" /><span className="flex-1 font-label text-label-lg">{pj.openDrive}</span><ExternalLink className="w-4 h-4 text-slate-gray" />
              </a>
            ) : <p className="text-body-sm text-slate-gray">{pj.noDrive}</p>}
          </Card>
        </div>
      </div>

      <ProjectFormDialog open={edit} onClose={() => setEdit(false)} project={project} options={projectOptions} t={t} me={me} />
      <TaskFormDialog open={taskOpen !== null} onClose={() => setTaskOpen(null)} task={taskOpen === "new" ? null : taskOpen} options={taskOptions} t={t} me={me} defaults={{ projectId: project.id }} />
      <Dialog open={confirm} onClose={() => setConfirm(false)} size="sm" title={pj.delete} closeLabel={pj.cancel}
        footer={<><Button variant="secondary" onClick={() => setConfirm(false)}>{pj.cancel}</Button><Button variant="danger" loading={pending} onClick={() => start(async () => { await deleteProject(project.id); toast(pj.deleted); router.push(`${base}/projects`); })}>{t.tk.delete}</Button></>}>
        <p className="text-body-sm text-slate-gray">{pj.confirmDelete}</p>
      </Dialog>
    </main>
  );
}
