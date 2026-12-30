import { getDictionary } from "@/i18n/dictionaries";
import { load } from "@/lib/db/repo";
import { AutomationsView } from "./automations-view";

export default async function AutomationsPage({ params }: PageProps<"/[lang]/admin/automations">) {
  const { lang } = await params;
  const t = await getDictionary();
  const { data } = await load();
  const rows = data.projects.flatMap((p) => p.automations.map((a) => ({
    ...a, projectId: p.id, project: p.name, client: data.clients.find((c) => c.id === p.clientId)?.name ?? "",
  })));
  return <AutomationsView lang={lang} rows={rows} t={{ au: t.au, enums: t.enums }} />;
}
