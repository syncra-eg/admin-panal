"use server";

import { refresh } from "next/cache";
import { api } from "@/lib/api";
import type { LeadSource, LeadStage } from "@/lib/db/types";

export type ImportRow = {
  company: string; contactName: string; phone: string; email: string; website: string;
  city: string; industry: string; notes: string; value: number;
  action: "create" | "merge";
  mergeId?: string;
};

export type ImportSettings = { fileName: string; totalRows: number; source: LeadSource; owner: string | "round_robin"; stage: LeadStage; tag: string };

export async function importLeads(rows: ImportRow[], settings: ImportSettings) {
  const data = await api<{ batchId: string; created: number; merged: number }>("POST", "/lead-imports", { rows, ...settings });
  refresh();
  return { ok: true as const, data };
}

/** Removes the leads a batch created. */
export async function undoImport(batchId: string) {
  const data = await api<{ removed: number }>("DELETE", `/lead-imports/${batchId}`);
  refresh();
  return { ok: true as const, data };
}
