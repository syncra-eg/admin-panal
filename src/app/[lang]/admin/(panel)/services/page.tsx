import { getDictionary } from "@/i18n/dictionaries";
import { load } from "@/lib/db/repo";
import { ServicesView } from "./services-view";

export default async function ServicesPage({ params }: PageProps<"/[lang]/admin/services">) {
  const { lang } = await params;
  const t = await getDictionary();
  const { data } = await load();
  const rows = data.services.map((s) => ({
    service: s,
    leads: data.leads.filter((l) => l.serviceId === s.id && l.stage !== "lost").length,
    projects: data.projects.filter((p) => p.serviceId === s.id).length,
    won: data.leads.filter((l) => l.serviceId === s.id && l.stage === "won").reduce((sum, l) => sum + l.value, 0),
  }));
  return <ServicesView lang={lang} rows={rows} templates={data.settings.templates} t={{ sv: t.sv }} />;
}
