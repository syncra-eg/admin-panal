"use server";

import { refresh } from "next/cache";
import { mutate, newId } from "@/lib/db/store";
import type { DB, Task, TaskStatus } from "@/lib/db/types";
import { guard } from "./guard";

/** Project progress follows its finished tasks */
function syncProgress(db: DB, projectId: string | null) {
  if (!projectId) return;
  const p = db.projects.find((x) => x.id === projectId);
  const list = db.tasks.filter((x) => x.projectId === projectId);
  if (p && list.length) p.progress = Math.round((list.filter((x) => x.status === "done").length / list.length) * 100);
}

export type TaskInput = Pick<Task, "title" | "status" | "priority" | "assigneeId" | "dueDate" | "projectId" | "leadId">;

export async function createTask(input: TaskInput) {
  const { unitId } = await guard();
  if (!input.title.trim()) return { ok: false as const, error: "title" };
  const id = await mutate((db) => {
    const task: Task = { ...input, title: input.title.trim(), id: newId("task"), unitId, createdAt: new Date().toISOString() };
    db.tasks.unshift(task);
    syncProgress(db, task.projectId);
    return task.id;
  });
  refresh();
  return { ok: true as const, data: { id } };
}

export async function updateTask(id: string, change: Partial<TaskInput>) {
  const { unitId } = await guard();
  await mutate((db) => {
    const task = db.tasks.find((x) => x.id === id && x.unitId === unitId);
    if (!task) return;
    const before = task.projectId;
    Object.assign(task, change);
    syncProgress(db, task.projectId);
    if (before !== task.projectId) syncProgress(db, before);
  });
  refresh();
  return { ok: true as const };
}

export async function setTaskStatus(id: string, status: TaskStatus) {
  return updateTask(id, { status });
}

export async function deleteTask(id: string) {
  const { unitId } = await guard();
  const removed = await mutate((db) => {
    const task = db.tasks.find((x) => x.id === id && x.unitId === unitId);
    db.tasks = db.tasks.filter((x) => x !== task);
    syncProgress(db, task?.projectId ?? null);
    return task ?? null;
  });
  refresh();
  return { ok: true as const, data: { removed } };
}

export async function restoreTask(task: Task) {
  const { unitId } = await guard();
  if (task.unitId !== unitId) return { ok: false as const, error: "unit" };
  await mutate((db) => {
    if (!db.tasks.some((x) => x.id === task.id)) db.tasks.unshift(task);
    syncProgress(db, task.projectId);
  });
  refresh();
  return { ok: true as const };
}
