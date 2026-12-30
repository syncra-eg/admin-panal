"use server";

import { refresh } from "next/cache";
import { api, attempt } from "@/lib/api";
import type { ActivityType, Lead, LeadStage } from "@/lib/db/types";

export type LeadInput = Pick<
  Lead,
  "company" | "contactName" | "phone" | "email" | "website" | "city" | "industry" | "source" | "stage" | "serviceId" | "value" | "ownerId" | "tags" | "notes" | "nextFollowUpAt"
>;

export async function createLead(input: LeadInput) {
  const res = await attempt(() => api<{ id: string }>("POST", "/leads", input));
  refresh();
  return res;
}

export async function updateLead(id: string, input: Partial<LeadInput> & { lostReason?: string | null }) {
  const res = await attempt(() => api("PATCH", `/leads/${id}`, input));
  refresh();
  return res;
}

export async function moveLead(id: string, stage: LeadStage, lostReason?: string) {
  await api("PATCH", `/leads/${id}`, { stage, ...(stage === "lost" ? { lostReason: lostReason ?? null } : {}) });
  refresh();
}

export async function deleteLeads(ids: string[]) {
  await api("DELETE", "/leads", { ids });
  refresh();
}

/** Puts deleted leads back (for the "Undo" button). */
export async function restoreLeads(ids: string[]) {
  await api("POST", "/leads/restore", { ids });
  refresh();
}

export async function bulkUpdateLeads(ids: string[], change: { stage?: LeadStage; ownerId?: string; addTag?: string }) {
  await api("PATCH", "/leads", { ids, ...change });
  refresh();
}

export async function logActivity(leadId: string, type: ActivityType, text: string, opts: { clearFollowUp?: boolean } = {}) {
  await api("POST", `/leads/${leadId}/activities`, { type, text, ...opts });
  refresh();
}

export async function setFollowUp(leadId: string, at: string | null) {
  await api("PATCH", `/leads/${leadId}`, { nextFollowUpAt: at });
  refresh();
}

/** Won deal -> client (+ a project for the chosen service). */
export async function convertLead(leadId: string, opts: { createProject: boolean }) {
  const res = await attempt(() => api<{ clientId: string; projectId: string | null }>("POST", `/leads/${leadId}/conversion`, opts));
  refresh();
  return res;
}

export async function deleteActivity(id: string) {
  await api("DELETE", `/activities/${id}`);
  refresh();
}
