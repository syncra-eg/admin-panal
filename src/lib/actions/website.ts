"use server";

import { refresh } from "next/cache";
import { api, attempt } from "@/lib/api";
import type { WebsiteProject } from "@/lib/db/types";

export type WebsiteProjectInput = Pick<WebsiteProject, "slug" | "services" | "published" | "en" | "ar">;

export async function saveWebsiteProject(id: string | null, input: WebsiteProjectInput) {
  const res = await attempt(() => (id ? api("PATCH", `/website/projects/${id}`, input) : api("POST", "/website/projects", input)));
  refresh();
  return res;
}

export async function deleteWebsiteProject(id: string) {
  await api("DELETE", `/website/projects/${id}`);
  refresh();
}

/** The website shows the projects in this order; the first three are on its home page. */
export async function reorderWebsiteProjects(ids: string[]) {
  await api("PUT", "/website/projects/reorder", { ids });
  refresh();
}
