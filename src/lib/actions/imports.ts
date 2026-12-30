"use server";

import { refresh } from "next/cache";
import { mutate, newId } from "@/lib/db/store";
import type { Lead, LeadSource, LeadStage } from "@/lib/db/types";
import { guard } from "./guard";

export type ImportRow = {
  company: string; contactName: string; phone: string; email: string; website: string;
  city: string; industry: string; notes: string; value: number;
  action: "create" | "merge";
  mergeId?: string;
};

export type ImportSettings = { fileName: string; totalRows: number; source: LeadSource; owner: string | "round_robin"; stage: LeadStage; tag: string };

export async function importLeads(rows: ImportRow[], settings: ImportSettings) {
  const { user, unitId } = await guard();
  const result = await mutate((db) => {
    const now = new Date().toISOString();
    const batchId = newId("imp");
    const owners = db.users.filter((u) => u.active && u.unitIds.includes(unitId) && u.role !== "automation").map((u) => u.id);
    let turn = 0;
    const created: string[] = [];
    let merged = 0;

    for (const r of rows.slice(0, 5000)) {
      if (r.action === "merge" && r.mergeId) {
        const lead = db.leads.find((l) => l.id === r.mergeId && l.unitId === unitId);
        if (lead) {
          // Only fill what is empty: never overwrite what the team typed
          for (const k of ["contactName", "phone", "email", "website", "city", "industry"] as const) if (!lead[k] && r[k]) lead[k] = r[k];
          if (r.notes) lead.notes = lead.notes ? `${lead.notes}\n${r.notes}` : r.notes;
          if (settings.tag && !lead.tags.includes(settings.tag)) lead.tags.push(settings.tag);
          merged++;
          continue;
        }
      }
      const ownerId = settings.owner === "round_robin" ? owners[turn++ % Math.max(1, owners.length)] ?? user.id : settings.owner;
      const lead: Lead = {
        id: newId("lead"), unitId, company: r.company, contactName: r.contactName, phone: r.phone, email: r.email, website: r.website,
        city: r.city, industry: r.industry, source: settings.source, stage: settings.stage, serviceId: null, value: Math.max(0, r.value || 0),
        ownerId, tags: settings.tag ? [settings.tag] : [], notes: r.notes, lostReason: null, clientId: null, importId: batchId,
        createdAt: now, stageChangedAt: now, lastContactAt: null, nextFollowUpAt: null,
      };
      db.leads.unshift(lead);
      db.activities.push({ id: newId("act"), unitId, leadId: lead.id, clientId: null, projectId: null, type: "system", text: "", meta: { event: "imported", name: settings.fileName }, userId: user.id, at: now });
      created.push(lead.id);
    }

    db.imports.unshift({
      id: batchId, unitId, fileName: settings.fileName, totalRows: settings.totalRows, imported: created.length,
      skipped: Math.max(0, settings.totalRows - rows.length), merged, leadIds: created, userId: user.id, at: now, undone: false,
    });
    db.notifications.unshift({ id: newId("n"), unitId, kind: "import_done", subject: `${settings.fileName} (${created.length})`, href: "/leads", read: false, at: now });
    return { batchId, created: created.length, merged };
  });
  refresh();
  return { ok: true as const, data: result };
}

/** Removes the leads a batch created (only the ones nobody has worked on since). */
export async function undoImport(batchId: string) {
  const { unitId } = await guard();
  const removed = await mutate((db) => {
    const batch = db.imports.find((b) => b.id === batchId && b.unitId === unitId);
    if (!batch || batch.undone) return 0;
    const ids = new Set(batch.leadIds);
    const before = db.leads.length;
    db.leads = db.leads.filter((l) => !(ids.has(l.id) && l.importId === batchId));
    db.activities = db.activities.filter((a) => !(a.leadId && ids.has(a.leadId) && a.meta?.event === "imported"));
    batch.undone = true;
    return before - db.leads.length;
  });
  refresh();
  return { ok: true as const, data: { removed } };
}
