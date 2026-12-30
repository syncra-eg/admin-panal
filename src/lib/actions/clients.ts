"use server";

import { refresh } from "next/cache";
import { api, attempt } from "@/lib/api";
import type { Client, Project } from "@/lib/db/types";

export type ClientInput = Pick<Client, "name" | "contactName" | "phone" | "email" | "city" | "industry" | "driveUrl" | "status">;
export type ProjectInput = Pick<Project, "clientId" | "serviceId" | "name" | "stage" | "progress" | "value" | "ownerId" | "startDate" | "dueDate" | "driveUrl">;

export async function saveClient(id: string | null, input: ClientInput) {
  const res = await attempt(async () => (id ? (await api("PATCH", `/clients/${id}`, input), { id }) : api<{ id: string }>("POST", "/clients", input)));
  refresh();
  return res;
}

/** Clients with projects or invoices are archived ("former"), never hard-deleted. */
export async function deleteClient(id: string) {
  const data = await api<{ result: "archived" | "deleted" }>("DELETE", `/clients/${id}`);
  refresh();
  return { ok: true as const, data };
}

export async function saveProject(id: string | null, input: ProjectInput) {
  const res = await attempt(async () => (id ? (await api("PATCH", `/projects/${id}`, input), { id }) : api<{ id: string }>("POST", "/projects", input)));
  refresh();
  return res;
}

export async function updateProject(id: string, change: Partial<ProjectInput>) {
  await api("PATCH", `/projects/${id}`, change);
  refresh();
}

export async function deleteProject(id: string) {
  await api("DELETE", `/projects/${id}`);
  refresh();
}

export async function addAutomation(projectId: string, name: string) {
  await api("PUT", `/projects/${projectId}/automations`, { name });
  refresh();
}

export async function setAutomationStatus(projectId: string, name: string, status: "active" | "paused") {
  await api("PUT", `/projects/${projectId}/automations`, { name, status });
  refresh();
}

export async function addProjectNote(projectId: string, text: string) {
  await api("POST", `/projects/${projectId}/notes`, { text });
  refresh();
}
