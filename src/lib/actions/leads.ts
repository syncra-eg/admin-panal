"use server";

import { refresh } from "next/cache";
import { mutate, newId } from "@/lib/db/store";
import { leadSources, leadStages, type ActivityType, type Lead, type LeadSource, type LeadStage } from "@/lib/db/types";
import { guard } from "./guard";

export type LeadInput = Pick<
  Lead,
  "company" | "contactName" | "phone" | "email" | "website" | "city" | "industry" | "source" | "stage" | "serviceId" | "value" | "ownerId" | "tags" | "notes" | "nextFollowUpAt"
>;
export type ActionResult<T = undefined> = { ok: true; data?: T } | { ok: false; error: string };

/** +20 10 1234 5678 style. Accepts 010..., 2010..., +2010..., with spaces or dashes. */
export async function normalizePhone(raw: string) {
  return normalizeEgPhone(raw);
}
function normalizeEgPhone(raw: string) {
  let d = raw.replace(/[^\d+]/g, "");
  if (d.startsWith("+")) d = d.slice(1);
  if (d.startsWith("0020")) d = d.slice(2);
  if (d.startsWith("20") && d.length === 12) d = d.slice(2);
  if (d.startsWith("0") && d.length === 11) d = d.slice(1);
  if (d.length === 10 && d.startsWith("1")) return `+20 ${d.slice(0, 2)} ${d.slice(2, 6)} ${d.slice(6)}`;
  return raw.trim();
}

function clean(input: Partial<LeadInput>): Partial<LeadInput> {
  const out: Partial<LeadInput> = { ...input };
  if (out.company !== undefined) out.company = out.company.trim();
  if (out.contactName !== undefined) out.contactName = out.contactName.trim();
  if (out.phone !== undefined) out.phone = normalizeEgPhone(out.phone);
  if (out.email !== undefined) out.email = out.email.trim().toLowerCase();
  if (out.website !== undefined) out.website = out.website.trim().replace(/^https?:\/\//, "").replace(/\/$/, "");
  if (out.value !== undefined) out.value = Math.max(0, Math.round(Number(out.value) || 0));
  if (out.source !== undefined && !leadSources.includes(out.source as LeadSource)) out.source = "website";
  if (out.stage !== undefined && !leadStages.includes(out.stage as LeadStage)) out.stage = "new";
  return out;
}

export async function createLead(input: LeadInput): Promise<ActionResult<{ id: string }>> {
  const { user, unitId } = await guard();
  const data = clean(input) as LeadInput;
  if (!data.company) return { ok: false, error: "company" };
  const id = await mutate((db) => {
    const now = new Date().toISOString();
    const lead: Lead = {
      ...data, id: newId("lead"), unitId, lostReason: null, clientId: null, importId: null,
      createdAt: now, stageChangedAt: now, lastContactAt: null,
    };
    db.leads.unshift(lead);
    db.activities.push({ id: newId("act"), unitId, leadId: lead.id, clientId: null, projectId: null, type: "system", text: "", meta: { event: "created", source: lead.source }, userId: user.id, at: now });
    return lead.id;
  });
  refresh();
  return { ok: true, data: { id } };
}

export async function updateLead(id: string, input: Partial<LeadInput> & { lostReason?: string | null }): Promise<ActionResult> {
  const { user, unitId } = await guard();
  const data = clean(input);
  const found = await mutate((db) => {
    const lead = db.leads.find((l) => l.id === id && l.unitId === unitId);
    if (!lead) return false;
    const now = new Date().toISOString();
    if (data.stage && data.stage !== lead.stage) {
      lead.stageChangedAt = now;
      db.activities.push({ id: newId("act"), unitId, leadId: id, clientId: null, projectId: null, type: "stage", text: "", meta: { event: "stage", stage: data.stage }, userId: user.id, at: now });
      if (data.stage === "won" || data.stage === "lost") lead.nextFollowUpAt = null;
      if (data.stage !== "lost") lead.lostReason = null;
    }
    Object.assign(lead, data);
    return true;
  });
  if (!found) return { ok: false, error: "notFound" };
  refresh();
  return { ok: true };
}

export async function moveLead(id: string, stage: LeadStage, lostReason?: string) {
  return updateLead(id, { stage, ...(stage === "lost" ? { lostReason: lostReason ?? null } : {}) });
}

export async function deleteLeads(ids: string[]): Promise<ActionResult<{ deleted: Lead[] }>> {
  const { unitId } = await guard();
  const deleted = await mutate((db) => {
    const gone = db.leads.filter((l) => ids.includes(l.id) && l.unitId === unitId);
    db.leads = db.leads.filter((l) => !gone.includes(l));
    return gone;
  });
  refresh();
  return { ok: true, data: { deleted } };
}

/** Puts deleted leads back (for the "Undo" button). */
export async function restoreLeads(leads: Lead[]): Promise<ActionResult> {
  const { unitId } = await guard();
  await mutate((db) => {
    const existing = new Set(db.leads.map((l) => l.id));
    db.leads.unshift(...leads.filter((l) => l.unitId === unitId && !existing.has(l.id)));
  });
  refresh();
  return { ok: true };
}

export async function bulkUpdateLeads(ids: string[], change: { stage?: LeadStage; ownerId?: string; addTag?: string }): Promise<ActionResult> {
  const { user, unitId } = await guard();
  await mutate((db) => {
    const now = new Date().toISOString();
    for (const lead of db.leads) {
      if (!ids.includes(lead.id) || lead.unitId !== unitId) continue;
      if (change.stage && change.stage !== lead.stage) {
        lead.stage = change.stage;
        lead.stageChangedAt = now;
        db.activities.push({ id: newId("act"), unitId, leadId: lead.id, clientId: null, projectId: null, type: "stage", text: "", meta: { event: "stage", stage: change.stage }, userId: user.id, at: now });
      }
      if (change.ownerId) lead.ownerId = change.ownerId;
      if (change.addTag && !lead.tags.includes(change.addTag)) lead.tags.push(change.addTag);
    }
  });
  refresh();
  return { ok: true };
}

export async function logActivity(leadId: string, type: ActivityType, text: string, opts: { clearFollowUp?: boolean } = {}): Promise<ActionResult> {
  const { user, unitId } = await guard();
  await mutate((db) => {
    const lead = db.leads.find((l) => l.id === leadId && l.unitId === unitId);
    if (!lead) return;
    const now = new Date().toISOString();
    db.activities.push({ id: newId("act"), unitId, leadId, clientId: lead.clientId, projectId: null, type, text: text.trim(), userId: user.id, at: now });
    if (type !== "note") lead.lastContactAt = now;
    if (lead.stage === "new" && type !== "note") {
      lead.stage = "contacted";
      lead.stageChangedAt = now;
      db.activities.push({ id: newId("act"), unitId, leadId, clientId: null, projectId: null, type: "stage", text: "", meta: { event: "stage", stage: "contacted" }, userId: user.id, at: now });
    }
    if (opts.clearFollowUp) lead.nextFollowUpAt = null;
  });
  refresh();
  return { ok: true };
}

export async function setFollowUp(leadId: string, at: string | null): Promise<ActionResult> {
  const { unitId } = await guard();
  await mutate((db) => {
    const lead = db.leads.find((l) => l.id === leadId && l.unitId === unitId);
    if (lead) lead.nextFollowUpAt = at;
  });
  refresh();
  return { ok: true };
}

/** Won deal -> client (+ a project for the chosen service). Returns the new client id. */
export async function convertLead(leadId: string, opts: { createProject: boolean }): Promise<ActionResult<{ clientId: string; projectId: string | null }>> {
  const { user, unitId } = await guard();
  const result = await mutate((db) => {
    const lead = db.leads.find((l) => l.id === leadId && l.unitId === unitId);
    if (!lead) return null;
    const now = new Date().toISOString();
    let clientId = lead.clientId;
    if (!clientId) {
      clientId = newId("cl");
      db.clients.unshift({
        id: clientId, unitId, name: lead.company, contactName: lead.contactName, phone: lead.phone, email: lead.email,
        city: lead.city, industry: lead.industry, driveUrl: "", leadId: lead.id, status: "active", createdAt: now,
      });
    }
    let projectId: string | null = null;
    if (opts.createProject) {
      const service = db.services.find((s) => s.id === lead.serviceId);
      projectId = newId("prj");
      const due = new Date(Date.now() + (service?.durationDays ?? 14) * 86_400_000).toISOString();
      db.projects.unshift({
        id: projectId, unitId, clientId, serviceId: service?.id ?? null, name: service?.name ?? lead.company, stage: "discovery",
        progress: 0, value: lead.value, ownerId: user.id, startDate: now, dueDate: due, driveUrl: "", automations: [], createdAt: now,
      });
      // One starter task per service phase
      (service?.phases ?? []).forEach((phase, i) =>
        db.tasks.push({ id: newId("task"), unitId, projectId, leadId: null, title: phase, status: "todo", priority: i === 0 ? "high" : "medium", assigneeId: user.id, dueDate: null, createdAt: now }),
      );
    }
    if (lead.stage !== "won") lead.stageChangedAt = now;
    lead.stage = "won";
    lead.clientId = clientId;
    lead.nextFollowUpAt = null;
    db.activities.push({ id: newId("act"), unitId, leadId: lead.id, clientId, projectId, type: "system", text: "", meta: { event: "converted" }, userId: user.id, at: now });
    return { clientId, projectId };
  });
  if (!result) return { ok: false, error: "notFound" };
  refresh();
  return { ok: true, data: result };
}

export async function deleteActivity(id: string): Promise<ActionResult> {
  const { unitId } = await guard();
  await mutate((db) => {
    db.activities = db.activities.filter((a) => !(a.id === id && a.unitId === unitId && !a.meta?.event));
  });
  refresh();
  return { ok: true };
}
