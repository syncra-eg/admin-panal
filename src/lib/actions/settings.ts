"use server";

import { refresh } from "next/cache";
import { api, attempt } from "@/lib/api";
import type { Role, Service, Settings } from "@/lib/db/types";

export type ServiceInput = Pick<Service, "name" | "description" | "priceFrom" | "durationDays" | "recurring" | "active" | "phases">;

export async function saveService(id: string | null, { name, description, priceFrom, durationDays, recurring, active, phases }: ServiceInput) {
  const body = {
    name: name.trim(), description, recurring, active,
    phases: phases.map((p) => p.trim()).filter(Boolean),
    priceFrom: Math.max(0, Number(priceFrom) || 0),
    durationDays: Math.max(1, Math.round(Number(durationDays)) || 1),
  };
  await (id ? api("PATCH", `/services/${id}`, body) : api("POST", "/services", body));
  refresh();
}

export async function deleteService(id: string) {
  const data = await api<{ result: "archived" | "deleted" }>("DELETE", `/services/${id}`);
  refresh();
  return { ok: true as const, data };
}

type SettingsChange = Partial<Pick<Settings, "companyName" | "companyEmail" | "companyPhone" | "companyAddress" | "invoiceNotes" | "tags" | "lostReasons" | "templates">>;

export async function saveSettings(change: SettingsChange) {
  const res = await attempt(() => api("PATCH", "/settings", change));
  refresh();
  return res;
}

export type MemberInput = { name: string; email: string; role: Role; active: boolean; password?: string };

export async function saveUser(id: string | null, input: MemberInput) {
  const res = await attempt(() => (id ? api("PATCH", `/members/${id}`, input) : api("POST", "/members", input)));
  refresh();
  return res;
}
