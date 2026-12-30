import { getDictionary } from "@/i18n/dictionaries";
import { load } from "@/lib/db/repo";
import { invoicePaid, invoiceStatus, invoiceTotal } from "@/lib/db/derive";
import { Empty } from "@/components/ui/kit";
import { projectOptions, taskOptions } from "@/components/forms/options";
import { ProjectDetail } from "./project-detail";

export default async function ProjectPage({ params }: PageProps<"/[lang]/admin/projects/[projectId]">) {
  const { lang, projectId } = await params;
  const t = await getDictionary();
  const { user, data, now } = await load();
  const project = data.projects.find((p) => p.id === projectId);
  if (!project) return <main className="p-6"><Empty title={t.pj.notFound} /></main>;

  const invoices = data.invoices.filter((i) => i.projectId === project.id && i.sent);
  return (
    <ProjectDetail
      lang={lang}
      now={now}
      me={user.id}
      project={project}
      client={data.clients.find((c) => c.id === project.clientId) ?? null}
      service={data.services.find((s) => s.id === project.serviceId)?.name ?? ""}
      tasks={data.tasks.filter((x) => x.projectId === project.id)}
      notes={data.activities.filter((a) => a.projectId === project.id).sort((a, b) => b.at.localeCompare(a.at))}
      users={data.users.map((u) => ({ id: u.id, name: u.name, initials: u.initials }))}
      finance={{
        invoiced: invoices.reduce((s, i) => s + invoiceTotal(i), 0),
        collected: invoices.reduce((s, i) => s + invoicePaid(i, data.payments), 0),
        invoices: invoices.map((i) => ({ id: i.id, number: i.number, total: invoiceTotal(i), status: invoiceStatus(i, data.payments, now) })),
      }}
      projectOptions={projectOptions(data)}
      taskOptions={taskOptions(data)}
      t={{ pj: t.pj, tk: t.tk, enums: t.enums, lp: t.lp }}
    />
  );
}
