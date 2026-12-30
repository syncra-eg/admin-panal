"use server";

import { refresh } from "next/cache";
import { api } from "@/lib/api";
import type { Task, TaskStatus } from "@/lib/db/types";

export type TaskInput = Pick<Task, "title" | "status" | "priority" | "assigneeId" | "dueDate" | "projectId" | "leadId">;

export async function createTask(input: TaskInput) {
  await api("POST", "/tasks", input);
  refresh();
}

export async function updateTask(id: string, change: Partial<TaskInput>) {
  await api("PATCH", `/tasks/${id}`, change);
  refresh();
}

export async function setTaskStatus(id: string, status: TaskStatus) {
  await updateTask(id, { status });
}

export async function deleteTask(id: string) {
  await api("DELETE", `/tasks/${id}`);
  refresh();
}

/** Puts a deleted task back (for the "Undo" button). */
export async function restoreTask(id: string) {
  await api("POST", "/tasks/restore", { ids: [id] });
  refresh();
}
