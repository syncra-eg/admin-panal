import type { Workspace } from "@/lib/db/types";
import type { ProjectOptions } from "./project-form";
import type { TaskOptions } from "./task-form";

export const projectOptions = (data: Workspace): ProjectOptions => ({
  clients: data.clients.filter((c) => c.status !== "former").map((c) => ({ id: c.id, name: c.name })),
  services: data.services.filter((s) => s.active).map((s) => ({ id: s.id, name: s.name, durationDays: s.durationDays, priceFrom: s.priceFrom })),
  users: data.users.filter((u) => u.active).map((u) => ({ id: u.id, name: u.name })),
});

export const taskOptions = (data: Workspace): TaskOptions => ({
  users: data.users.filter((u) => u.active).map((u) => ({ id: u.id, name: u.name })),
  projects: data.projects.map((p) => ({ id: p.id, name: `${data.clients.find((c) => c.id === p.clientId)?.name ?? ""} · ${p.name}` })),
  leads: data.leads.filter((l) => l.stage !== "won" && l.stage !== "lost").map((l) => ({ id: l.id, name: l.company })),
});
