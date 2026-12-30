"use server";

import { refresh } from "next/cache";
import { mutate, newId } from "@/lib/db/store";
import type { Client, Project } from "@/lib/db/types";
import { guard } from "./guard";

export type ClientInput = Pick<Client, "name" | "contactName" | "phone" | "email" | "city" | "industry" | "driveUrl" | "status">;
export type ProjectInput = Pick<Project, "clientId" | "serviceId" | "name" | "stage" | "progress" | "value" | "ownerId" | "startDate" | "dueDate" | "driveUrl">;

export async function saveClient(id: string | null, input: ClientInput) {
  const { unitId } = await guard();
  if (!input.name.trim()) return { ok: false as const, error: "name" };
  const clientId = await mutate((db) => {
    if (id) {
      const c = db.clients.find((x) => x.id === id && x.unitId === unitId);
      if (c) Object.assign(c, input, { name: input.name.trim() });
      return id;
    }
    const c: Client = { ...input, name: input.name.trim(), id: newId("cl"), unitId, leadId: null, createdAt: new Date().toISOString() };
    db.clients.unshift(c);
    return c.id;
  });
  refresh();
  return { ok: true as const, data: { id: clientId } };
}

/** Clients with projects or invoices are archived ("former"), never hard-deleted. */
export async function deleteClient(id: string) {
  const { unitId } = await guard();
  const result = await mutate((db) => {
    const linked = db.projects.some((p) => p.clientId === id) || db.invoices.some((i) => i.clientId === id);
    const c = db.clients.find((x) => x.id === id && x.unitId === unitId);
    if (!c) return "missing";
    if (linked) { c.status = "former"; return "archived"; }
    db.clients = db.clients.filter((x) => x !== c);
    return "deleted";
  });
  refresh();
  return { ok: true as const, data: { result } };
}

export async function saveProject(id: string | null, input: ProjectInput) {
  const { user, unitId } = await guard();
  if (!input.name.trim() || !input.clientId) return { ok: false as const, error: "required" };
  const projectId = await mutate((db) => {
    if (id) {
      const p = db.projects.find((x) => x.id === id && x.unitId === unitId);
      if (p) Object.assign(p, input);
      return id;
    }
    const now = new Date().toISOString();
    const p: Project = { ...input, id: newId("prj"), unitId, automations: [], createdAt: now };
    db.projects.unshift(p);
    const service = db.services.find((s) => s.id === input.serviceId);
    (service?.phases ?? []).forEach((phase, i) =>
      db.tasks.push({ id: newId("task"), unitId, projectId: p.id, leadId: null, title: phase, status: "todo", priority: i === 0 ? "high" : "medium", assigneeId: input.ownerId || user.id, dueDate: null, createdAt: now }),
    );
    return p.id;
  });
  refresh();
  return { ok: true as const, data: { id: projectId } };
}

export async function updateProject(id: string, change: Partial<ProjectInput>) {
  const { unitId } = await guard();
  await mutate((db) => {
    const p = db.projects.find((x) => x.id === id && x.unitId === unitId);
    if (p) Object.assign(p, change);
  });
  refresh();
  return { ok: true as const };
}

export async function deleteProject(id: string) {
  const { unitId } = await guard();
  await mutate((db) => {
    db.projects = db.projects.filter((x) => !(x.id === id && x.unitId === unitId));
    db.tasks = db.tasks.filter((x) => x.projectId !== id);
  });
  refresh();
  return { ok: true as const };
}

export async function addAutomation(projectId: string, name: string) {
  const { unitId } = await guard();
  await mutate((db) => {
    const p = db.projects.find((x) => x.id === projectId && x.unitId === unitId);
    if (p && name.trim()) p.automations.push({ name: name.trim(), status: "active", runs: 0 });
  });
  refresh();
  return { ok: true as const };
}

export async function setAutomationStatus(projectId: string, name: string, status: "active" | "paused") {
  const { unitId } = await guard();
  await mutate((db) => {
    const a = db.projects.find((x) => x.id === projectId && x.unitId === unitId)?.automations.find((x) => x.name === name);
    if (a) a.status = status;
  });
  refresh();
  return { ok: true as const };
}

export async function addProjectNote(projectId: string, text: string) {
  const { user, unitId } = await guard();
  await mutate((db) => {
    const p = db.projects.find((x) => x.id === projectId && x.unitId === unitId);
    if (p && text.trim()) db.activities.push({ id: newId("act"), unitId, leadId: null, clientId: p.clientId, projectId, type: "note", text: text.trim(), userId: user.id, at: new Date().toISOString() });
  });
  refresh();
  return { ok: true as const };
}
