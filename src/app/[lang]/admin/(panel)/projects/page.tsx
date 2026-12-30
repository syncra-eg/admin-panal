import { getDictionary } from "@/i18n/dictionaries";
import { load } from "@/lib/db/repo";
import { projectOptions } from "@/components/forms/options";
import { ProjectsView } from "./projects-view";

export default async function ProjectsPage({ params }: PageProps<"/[lang]/admin/projects">) {
  const { lang } = await params;
  const t = await getDictionary();
  const { user, data, now } = await load();
  const rows = data.projects.map((p) => ({
    project: p,
    client: data.clients.find((c) => c.id === p.clientId)?.name ?? "",
    service: data.services.find((s) => s.id === p.serviceId)?.name ?? "",
    owner: data.users.find((u) => u.id === p.ownerId),
    openTasks: data.tasks.filter((x) => x.projectId === p.id && x.status !== "done").length,
    flowError: p.automations.some((a) => a.status === "error"),
  }));
  return <ProjectsView lang={lang} now={now} me={user.id} rows={rows} options={projectOptions(data)} t={{ pj: t.pj, enums: t.enums }} />;
}
