"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { useMemo, useOptimistic, useState, useTransition } from "react";
import { Plus, Search } from "lucide-react";
import type { Dictionary } from "@/i18n/dictionaries";
import { setTaskStatus } from "@/lib/actions/tasks";
import { taskStatuses, type Task, type TaskStatus } from "@/lib/db/types";
import { date } from "@/lib/format";
import { label } from "@/lib/labels";
import { priorityTone } from "@/lib/tones";
import { Avatar, Badge, Button } from "@/components/ui/kit";
import { MultiFilter, Tabs } from "@/components/ui/filters";
import { TaskFormDialog, type TaskOptions } from "@/components/forms/task-form";

type T = { tk: Dictionary["tk"]; enums: Dictionary["enums"] };

export function TasksBoard({ lang, now, me, tasks, users, options, t }: { lang: string; now: number; me: string; tasks: Task[]; users: { id: string; name: string; initials: string }[]; options: TaskOptions; t: T }) {
  const { tk, enums } = t;
  const router = useRouter();
  const params = useSearchParams();
  const [, start] = useTransition();
  const [who, setWho] = useState<"mine" | "all">("mine");
  const [q, setQ] = useState("");
  const [prio, setPrio] = useState<string[]>([]);
  const [projects, setProjects] = useState<string[]>([]);
  const [over, setOver] = useState<TaskStatus | null>(null);
  const [editing, setEditing] = useState<Task | null | "new">(params.get("new") === "1" ? "new" : null);
  const [list, move] = useOptimistic(tasks, (all, m: { id: string; status: TaskStatus }) => all.map((x) => (x.id === m.id ? { ...x, status: m.status } : x)));
  const userById = new Map(users.map((u) => [u.id, u]));
  const projectName = new Map(options.projects.map((p) => [p.id, p.name]));
  const leadName = new Map(options.leads.map((p) => [p.id, p.name]));
  const endOfDay = new Date(now); endOfDay.setHours(23, 59, 59, 999);

  const visible = useMemo(() => {
    const n = q.trim().toLowerCase();
    return list
      .filter((x) => (who === "all" || x.assigneeId === me) && (!n || x.title.toLowerCase().includes(n)) && (!prio.length || prio.includes(x.priority)) && (!projects.length || projects.includes(x.projectId ?? "none")))
      .sort((a, b) => (a.dueDate ?? "9999").localeCompare(b.dueDate ?? "9999"));
  }, [list, who, me, q, prio, projects]);

  return (
    <main className="p-6 flex flex-col gap-4 min-w-0">
      <div className="flex items-center justify-between gap-3 flex-wrap">
        <div className="flex items-center gap-3 flex-wrap">
          <Tabs value={who} onChange={setWho} tabs={[{ value: "mine", label: tk.mine, count: list.filter((x) => x.assigneeId === me && x.status !== "done").length }, { value: "all", label: tk.all, count: list.filter((x) => x.status !== "done").length }]} />
          <div className="relative w-60">
            <Search className="w-4 h-4 text-slate-gray absolute start-3 top-1/2 -translate-y-1/2" />
            <input type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder={tk.search} className="w-full ps-9 pe-3 py-1.5 rounded-full border border-border-subtle bg-surface text-body-sm focus:outline-none focus:ring-2 focus:ring-electric-blue" />
          </div>
          <MultiFilter label={tk.priority} value={prio} onChange={setPrio} options={(["high", "medium", "low"] as const).map((p) => ({ value: p, label: label(enums, "prio", p) }))} />
          <MultiFilter label={tk.project} value={projects} onChange={setProjects} options={[...options.projects.map((p) => ({ value: p.id, label: p.name })), { value: "none", label: tk.none }]} />
        </div>
        <Button onClick={() => setEditing("new")}><Plus className="w-4 h-4" />{tk.add}</Button>
      </div>
      <p className="text-label-sm text-slate-gray -mt-1">{tk.dragHint}</p>

      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4 items-start">
        {taskStatuses.map((s) => {
          const col = visible.filter((x) => x.status === s);
          return (
            <section key={s} aria-label={label(enums, "task", s)}
              onDragOver={(e) => { e.preventDefault(); setOver(s); }} onDragLeave={() => setOver(null)}
              onDrop={(e) => { e.preventDefault(); setOver(null); const id = e.dataTransfer.getData("text/plain"); if (id) start(async () => { move({ id, status: s }); await setTaskStatus(id, s); }); }}
              className={`min-w-0 rounded-md border p-2 flex flex-col gap-2 min-h-48 transition-colors ${over === s ? "bg-electric-blue-container border-electric-blue" : "bg-surface-subtle border-border-subtle"}`}>
              <header className="flex items-center justify-between px-1 pt-1 pb-0.5">
                <span className="font-label text-label-lg">{label(enums, "task", s)}</span>
                <span className="font-mono text-label-sm text-slate-gray">{col.length}</span>
              </header>
              {col.length === 0 && <p className="text-center text-label-sm text-slate-gray py-6">{tk.empty}</p>}
              {col.map((x) => {
                const a = userById.get(x.assigneeId);
                const due = x.dueDate ? new Date(x.dueDate).getTime() : null;
                const overdue = due !== null && due < now && x.status !== "done" && new Date(x.dueDate!).toDateString() !== new Date(now).toDateString();
                const today = due !== null && due <= endOfDay.getTime() && !overdue;
                const ctx = x.projectId ? projectName.get(x.projectId) : x.leadId ? leadName.get(x.leadId) : "";
                return (
                  <div key={x.id} role="button" tabIndex={0} draggable onDragStart={(e) => e.dataTransfer.setData("text/plain", x.id)} onClick={() => setEditing(x)} onKeyDown={(e) => { if (e.key === "Enter") setEditing(x); }}
                    className="min-w-0 text-start bg-surface border border-border-subtle rounded p-3 hover:border-border-strong hover:shadow-sm cursor-grab">
                    <span className="flex items-start gap-2.5">
                      <input type="checkbox" checked={x.status === "done"} aria-label={label(enums, "task", "done")} onClick={(e) => e.stopPropagation()}
                        onChange={(e) => { const st: TaskStatus = e.target.checked ? "done" : "todo"; start(async () => { move({ id: x.id, status: st }); await setTaskStatus(x.id, st); }); }}
                        className="mt-0.5 rounded border-border-strong text-primary" />
                      <span className="flex-1 min-w-0">
                        <span className={`block text-body-sm break-words ${x.status === "done" ? "line-through text-slate-gray" : ""}`}>{x.title}</span>
                        {ctx && <span className="block text-label-sm text-slate-gray truncate mt-0.5">{ctx}</span>}
                      </span>
                    </span>
                    <span className="flex items-center justify-between mt-2.5">
                      <Badge tone={priorityTone[x.priority]}>{label(enums, "prio", x.priority)}</Badge>
                      <span className="flex items-center gap-1.5">
                        <span className={`text-label-sm ${overdue ? "text-danger-text font-medium" : today ? "text-electric-blue-text" : "text-slate-gray"}`}>
                          {x.dueDate ? (overdue ? `${tk.overdue} · ${date(x.dueDate, lang)}` : today ? tk.today : date(x.dueDate, lang)) : tk.noDate}
                        </span>
                        {a && <Avatar initials={a.initials} className="w-6 h-6" />}
                      </span>
                    </span>
                  </div>
                );
              })}
            </section>
          );
        })}
      </div>

      <TaskFormDialog open={editing !== null} onClose={() => { setEditing(null); if (params.get("new")) router.replace(`/${lang}/admin/tasks`); }} task={editing === "new" ? null : editing} options={options} t={t} me={me} />
    </main>
  );
}
