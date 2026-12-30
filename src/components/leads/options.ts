import type { Workspace } from "@/lib/db/types";
import type { LeadFormOptions } from "./lead-form";

/** Choices for the lead form, built on the server from the unit's data. */
export const leadFormOptions = (data: Workspace): LeadFormOptions => ({
  services: data.services.filter((s) => s.active).map((s) => ({ id: s.id, name: s.name })),
  users: data.users.filter((u) => u.active).map((u) => ({ id: u.id, name: u.name })),
  tags: data.settings.tags,
  industries: Array.from(new Set([...data.settings.industries, ...data.leads.map((l) => l.industry).filter(Boolean)])).sort(),
  cities: Array.from(new Set([...data.settings.cities, ...data.leads.map((l) => l.city).filter(Boolean)])).sort(),
  lostReasons: data.settings.lostReasons,
  phones: data.leads.filter((l) => l.phone).map((l) => ({ id: l.id, phone: l.phone, company: l.company })),
});
