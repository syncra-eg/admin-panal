"use client";

import Link from "next/link";
import { useOptimistic, useTransition } from "react";
import { CalendarClock, Check, Phone } from "lucide-react";
import type { Dictionary } from "@/i18n/dictionaries";
import { fill } from "@/i18n/config";
import { logActivity, setFollowUp } from "@/lib/actions/leads";
import { setTaskStatus } from "@/lib/actions/tasks";
import { date, time } from "@/lib/format";
import { label } from "@/lib/labels";
import { Badge } from "@/components/ui/kit";
import { useToast } from "@/components/ui/toast";

type FollowUp = { id: string; company: string; contactName: string; phone: string; at: string; overdue: boolean; stage: string };

export function FollowUps({ lang, items, t, stages }: { lang: string; items: FollowUp[]; t: Dictionary["dash"]; stages: Dictionary["enums"] }) {
  const toast = useToast();
  const [, start] = useTransition();
  const [list, remove] = useOptimistic(items, (all, id: string) => all.filter((x) => x.id !== id));

  const act = (f: FollowUp, kind: "call" | "done" | "tomorrow") =>
    start(async () => {
      remove(f.id);
      if (kind === "call") {
        await logActivity(f.id, "call", "", { clearFollowUp: true });
        toast(fill(t.callLogged, { name: f.company }));
      } else if (kind === "done") {
        await setFollowUp(f.id, null);
        toast(fill(t.followUpDone, { name: f.company }), "success", { label: t.undo, run: () => start(async () => { await setFollowUp(f.id, f.at); }) });
      } else {
        const d = new Date();
        d.setDate(d.getDate() + 1);
        d.setHours(10, 0, 0, 0);
        await setFollowUp(f.id, d.toISOString());
        toast(t.movedTomorrow, "info", { label: t.undo, run: () => start(async () => { await setFollowUp(f.id, f.at); }) });
      }
    });

  if (list.length === 0) return <p className="text-body-sm text-slate-gray py-8 text-center">{t.noFollowUps}</p>;

  return (
    <ul className="flex flex-col divide-y divide-border-subtle -my-2">
      {list.map((f) => (
        <li key={f.id} className="py-2.5 flex items-center gap-3 group">
          <div className="min-w-0 flex-1">
            <Link href={`/${lang}/admin/leads/${f.id}`} className="block font-label text-label-lg text-midnight-navy truncate hover:text-electric-blue-text">{f.company}</Link>
            <p className="text-label-sm text-slate-gray truncate">
              {f.contactName} · {label(stages, "stage", f.stage)} ·{" "}
              <span className={f.overdue ? "text-danger-text" : ""}>{f.overdue ? `${t.overdue} ${date(f.at, lang)}` : time(f.at, lang)}</span>
            </p>
          </div>
          <div className="flex items-center gap-1 shrink-0">
            <a href={`tel:${f.phone.replace(/\s/g, "")}`} onClick={() => act(f, "call")} title={t.logCall} aria-label={t.logCall} className="w-8 h-8 rounded flex items-center justify-center text-electric-blue-text hover:bg-electric-blue-container">
              <Phone className="w-4 h-4" strokeWidth={2} aria-hidden="true" />
            </a>
            <button type="button" onClick={() => act(f, "tomorrow")} title={t.snooze} aria-label={t.snooze} className="w-8 h-8 rounded flex items-center justify-center text-slate-gray hover:bg-surface-subtle">
              <CalendarClock className="w-4 h-4" strokeWidth={2} aria-hidden="true" />
            </button>
            <button type="button" onClick={() => act(f, "done")} title={t.done} aria-label={t.done} className="w-8 h-8 rounded flex items-center justify-center text-success-text hover:bg-success-container">
              <Check className="w-4 h-4" strokeWidth={2} aria-hidden="true" />
            </button>
          </div>
        </li>
      ))}
    </ul>
  );
}

type MyTask = { id: string; title: string; dueDate: string | null; priority: string; overdue: boolean; project: string };

export function MyTasks({ lang, items, t, prio }: { lang: string; items: MyTask[]; t: Dictionary["dash"]; prio: Dictionary["enums"] }) {
  const toast = useToast();
  const [, start] = useTransition();
  const [list, remove] = useOptimistic(items, (all, id: string) => all.filter((x) => x.id !== id));

  if (list.length === 0) return <p className="text-body-sm text-slate-gray py-8 text-center">{t.noTasks}</p>;

  return (
    <ul className="flex flex-col gap-1 -mx-2">
      {list.map((x) => (
        <li key={x.id}>
          <label className="flex items-start gap-3 px-2 py-2 rounded hover:bg-surface-subtle cursor-pointer">
            <input
              type="checkbox"
              className="mt-0.5 rounded border-border-strong text-primary focus:ring-electric-blue"
              onChange={() =>
                start(async () => {
                  remove(x.id);
                  await setTaskStatus(x.id, "done");
                  toast(t.taskDone, "success", { label: t.undo, run: () => start(async () => { await setTaskStatus(x.id, "todo"); }) });
                })
              }
            />
            <span className="min-w-0 flex-1">
              <span className="block text-body-sm text-midnight-navy">{x.title}</span>
              <span className="block text-label-sm text-slate-gray truncate">
                {x.project && `${x.project} · `}
                <span className={x.overdue ? "text-danger-text" : ""}>{date(x.dueDate, lang)}</span>
              </span>
            </span>
            {x.priority === "high" && <Badge tone="red">{label(prio, "prio", x.priority)}</Badge>}
          </label>
        </li>
      ))}
    </ul>
  );
}
