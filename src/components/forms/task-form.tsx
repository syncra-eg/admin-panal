"use client";

import { useState, useTransition, type FormEvent } from "react";
import type { Dictionary } from "@/i18n/dictionaries";
import { createTask, deleteTask, restoreTask, updateTask, type TaskInput } from "@/lib/actions/tasks";
import { taskStatuses, type Task } from "@/lib/db/types";
import { toInputDate } from "@/lib/format";
import { label } from "@/lib/labels";
import { Button, Field, Input, Select } from "@/components/ui/kit";
import { Dialog } from "@/components/ui/dialog";
import { useToast } from "@/components/ui/toast";

export type TaskOptions = { users: { id: string; name: string }[]; projects: { id: string; name: string }[]; leads: { id: string; name: string }[] };
type T = { tk: Dictionary["tk"]; enums: Dictionary["enums"] };

export function TaskFormDialog({ open, onClose, task, options, t, me, defaults }: { open: boolean; onClose: () => void; task?: Task | null; options: TaskOptions; t: T; me: string; defaults?: Partial<TaskInput> }) {
  return (
    <Dialog open={open} onClose={onClose} size="md" title={task ? t.tk.editTitle : t.tk.newTitle} closeLabel={t.tk.cancel}>
      <TaskForm key={task?.id ?? "new"} task={task} options={options} t={t} me={me} defaults={defaults} onClose={onClose} />
    </Dialog>
  );
}

function TaskForm({ task, options, t, me, defaults, onClose }: { task?: Task | null; options: TaskOptions; t: T; me: string; defaults?: Partial<TaskInput>; onClose: () => void }) {
  const { tk, enums } = t;
  const toast = useToast();
  const [pending, start] = useTransition();
  const [error, setError] = useState("");
  const v = { ...defaults, ...task };

  const submit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    const get = (k: string) => String(f.get(k) ?? "").trim();
    const input: TaskInput = {
      title: get("title"), status: get("status") as Task["status"], priority: get("priority") as Task["priority"], assigneeId: get("assigneeId"),
      dueDate: get("dueDate") ? new Date(`${get("dueDate")}T12:00:00`).toISOString() : null, projectId: get("projectId") || null, leadId: get("leadId") || null,
    };
    if (!input.title) return setError(tk.titleRequired);
    start(async () => {
      if (task) await updateTask(task.id, input);
      else await createTask(input);
      toast(tk.saved);
      onClose();
    });
  };

  return (
    <form onSubmit={submit} noValidate className="flex flex-col gap-4">
      <Field label={tk.title} error={error}><Input name="title" defaultValue={v.title} aria-invalid={!!error} /></Field>
      <div className="grid grid-cols-2 gap-4">
        <Field label={tk.status}>
          <Select name="status" defaultValue={v.status ?? "todo"}>{taskStatuses.map((s) => <option key={s} value={s}>{label(enums, "task", s)}</option>)}</Select>
        </Field>
        <Field label={tk.priority}>
          <Select name="priority" defaultValue={v.priority ?? "medium"}>{(["low", "medium", "high"] as const).map((s) => <option key={s} value={s}>{label(enums, "prio", s)}</option>)}</Select>
        </Field>
        <Field label={tk.assignee}>
          <Select name="assigneeId" defaultValue={v.assigneeId ?? me}>{options.users.map((u) => <option key={u.id} value={u.id}>{u.name}</option>)}</Select>
        </Field>
        <Field label={tk.due}><Input name="dueDate" type="date" dir="ltr" defaultValue={toInputDate(v.dueDate)} /></Field>
        <Field label={tk.project}>
          <Select name="projectId" defaultValue={v.projectId ?? ""}><option value="">{tk.none}</option>{options.projects.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}</Select>
        </Field>
        <Field label={tk.lead}>
          <Select name="leadId" defaultValue={v.leadId ?? ""}><option value="">{tk.none}</option>{options.leads.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}</Select>
        </Field>
      </div>
      <div className="flex items-center justify-between gap-2 pt-4 border-t border-border-subtle">
        {task ? (
          <Button variant="danger-ghost" onClick={() => start(async () => {
            const res = await deleteTask(task.id);
            onClose();
            const removed = res.data.removed;
            toast(tk.deleted, "success", removed ? { label: tk.undo, run: () => start(async () => { await restoreTask(removed); }) } : undefined);
          })}>{tk.delete}</Button>
        ) : <span />}
        <div className="flex gap-2">
          <Button variant="secondary" onClick={onClose}>{tk.cancel}</Button>
          <Button type="submit" loading={pending}>{tk.save}</Button>
        </div>
      </div>
    </form>
  );
}
