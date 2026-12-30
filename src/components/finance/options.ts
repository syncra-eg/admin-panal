import type { Workspace } from "@/lib/db/types";

export type Party = { id: string; name: string; contact: string; phone: string };
export type FinanceOptions = {
  leads: Party[];
  clients: Party[];
  projects: { id: string; name: string; clientId: string }[];
  services: { id: string; name: string; price: number }[];
  invoiceNotes: string;
  company: { name: string; email: string; phone: string; address: string };
};

export const financeOptions = (data: Workspace): FinanceOptions => ({
  leads: data.leads.filter((l) => l.stage !== "lost" && !l.clientId).map((l) => ({ id: l.id, name: l.company, contact: l.contactName, phone: l.phone })),
  clients: data.clients.filter((c) => c.status !== "former").map((c) => ({ id: c.id, name: c.name, contact: c.contactName, phone: c.phone })),
  projects: data.projects.map((p) => ({ id: p.id, name: p.name, clientId: p.clientId })),
  services: data.services.filter((s) => s.active).map((s) => ({ id: s.id, name: s.name, price: s.priceFrom })),
  invoiceNotes: data.settings.invoiceNotes,
  company: { name: data.settings.companyName, email: data.settings.companyEmail, phone: data.settings.companyPhone, address: data.settings.companyAddress },
});
