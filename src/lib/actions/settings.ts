"use server";

import { refresh } from "next/cache";
import { mutate, newId, resetDb } from "@/lib/db/store";
import type { Role, Service, Settings } from "@/lib/db/types";
import { guard } from "./guard";

export type ServiceInput = Pick<Service, "name" | "description" | "priceFrom" | "durationDays" | "recurring" | "active" | "phases">;

export async function saveService(id: string | null, input: ServiceInput) {
  const { unitId } = await guard();
  if (!input.name.trim()) return { ok: false as const, error: "name" };
  const clean = { ...input, name: input.name.trim(), phases: input.phases.map((p) => p.trim()).filter(Boolean), priceFrom: Math.max(0, Number(input.priceFrom) || 0), durationDays: Math.max(1, Number(input.durationDays) || 1) };
  await mutate((db) => {
    if (id) {
      const s = db.services.find((x) => x.id === id && x.unitId === unitId);
      if (s) Object.assign(s, clean);
    } else db.services.push({ ...clean, id: newId("svc"), unitId });
  });
  refresh();
  return { ok: true as const };
}

export async function deleteService(id: string) {
  const { unitId } = await guard();
  const res = await mutate((db) => {
    const used = db.leads.some((l) => l.serviceId === id) || db.projects.some((p) => p.serviceId === id);
    const s = db.services.find((x) => x.id === id && x.unitId === unitId);
    if (!s) return "missing";
    if (used) { s.active = false; return "archived"; }
    db.services = db.services.filter((x) => x !== s);
    return "deleted";
  });
  refresh();
  return { ok: true as const, data: { result: res } };
}

type SettingsChange = Partial<Pick<Settings, "companyName" | "companyEmail" | "companyPhone" | "companyAddress" | "invoiceNotes" | "tags" | "lostReasons" | "templates">>;

export async function saveSettings(change: SettingsChange) {
  const { user } = await guard();
  if (user.role !== "admin") return { ok: false as const, error: "forbidden" };
  await mutate((db) => {
    if (change.companyName !== undefined) db.settings.companyName = change.companyName.trim() || db.settings.companyName;
    for (const k of ["companyEmail", "companyPhone", "companyAddress", "invoiceNotes"] as const) if (change[k] !== undefined) db.settings[k] = change[k]!.trim();
    if (change.templates) db.settings.templates = change.templates.filter((x) => x.name.trim()).map((x) => ({ ...x, id: x.id || newId("tpl"), name: x.name.trim(), url: x.url.trim() }));
    if (change.tags) db.settings.tags = Array.from(new Set(change.tags.map((x) => x.trim()).filter(Boolean)));
    if (change.lostReasons) db.settings.lostReasons = Array.from(new Set(change.lostReasons.map((x) => x.trim()).filter(Boolean)));
  });
  refresh();
  return { ok: true as const };
}

export async function saveUser(id: string | null, input: { name: string; email: string; role: Role; active: boolean }) {
  const { user, unitId } = await guard();
  if (user.role !== "admin") return { ok: false as const, error: "forbidden" };
  if (!input.name.trim() || !input.email.trim()) return { ok: false as const, error: "required" };
  const initials = input.name.trim().split(/\s+/).slice(0, 2).map((w) => w[0]?.toUpperCase() ?? "").join("");
  await mutate((db) => {
    if (id) {
      const u = db.users.find((x) => x.id === id);
      if (u) Object.assign(u, { ...input, initials, ...(u.id === user.id ? { role: "admin", active: true } : {}) });
    } else db.users.push({ id: newId("u"), ...input, initials, unitIds: [unitId] });
  });
  refresh();
  return { ok: true as const };
}

/** Put all demo data back (front-end phase only). */
export async function resetDemoData() {
  const { user } = await guard();
  if (user.role !== "admin") return { ok: false as const, error: "forbidden" };
  await resetDb();
  refresh();
  return { ok: true as const };
}
