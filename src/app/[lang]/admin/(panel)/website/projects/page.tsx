import { getDictionary } from "@/i18n/dictionaries";
import { api } from "@/lib/api";
import { load } from "@/lib/db/repo";
import type { WebsiteProject } from "@/lib/db/types";
import { WebsiteProjectsView } from "./projects-view";

export default async function WebsiteProjectsPage({ params }: PageProps<"/[lang]/admin/website/projects">) {
  const { lang } = await params;
  const { web } = await getDictionary();
  const { user } = await load();
  if (user.role !== "admin") return <main className="p-6"><p className="text-body-sm text-warning-text bg-warning-container rounded px-3 py-2">{web.onlyAdmin}</p></main>;
  return <WebsiteProjectsView lang={lang} projects={await api<WebsiteProject[]>("GET", "/website/projects")} web={web} />;
}
