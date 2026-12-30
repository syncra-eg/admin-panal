import { getDictionary } from "@/i18n/dictionaries";
import { load } from "@/lib/db/repo";
import { ConsultationsView } from "./consultations-view";

/** Consultation requests are leads with the source "website", so there is one place to follow up on them. */
export default async function ConsultationsPage({ params }: PageProps<"/[lang]/admin/website/consultations">) {
  const { lang } = await params;
  const t = await getDictionary();
  const { data, now } = await load();
  const leads = data.leads.filter((l) => l.source === "website").sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  return <ConsultationsView lang={lang} now={now} leads={leads} t={{ web: t.web, enums: t.enums }} />;
}
