import Link from "next/link";
import { getDictionary } from "@/i18n/dictionaries";
import { load } from "@/lib/db/repo";
import { quoteTotal } from "@/lib/db/derive";
import { leadFormOptions } from "@/components/leads/options";
import { Empty } from "@/components/ui/kit";
import { LeadProfile } from "./lead-profile";

export default async function LeadPage({ params }: PageProps<"/[lang]/admin/leads/[leadId]">) {
  const { lang, leadId } = await params;
  const t = await getDictionary();
  const { user, data, now } = await load();
  const lead = data.leads.find((l) => l.id === leadId);

  if (!lead) {
    return (
      <main className="p-6">
        <Empty title={t.lp.notFound} action={<Link href={`/${lang}/admin/leads`} className="text-electric-blue-text hover:underline">{t.lp.backToLeads}</Link>} />
      </main>
    );
  }

  return (
    <LeadProfile
      lang={lang}
      now={now}
      me={user.id}
      lead={lead}
      activities={data.activities.filter((a) => a.leadId === lead.id).sort((a, b) => b.at.localeCompare(a.at))}
      tasks={data.tasks.filter((x) => x.leadId === lead.id)}
      quotes={data.quotes.filter((q) => q.leadId === lead.id).map((q) => ({ id: q.id, number: q.number, status: q.status, total: quoteTotal(q), issueDate: q.issueDate }))}
      users={data.users.map((u) => ({ id: u.id, name: u.name, initials: u.initials }))}
      service={data.services.find((s) => s.id === lead.serviceId)?.name ?? null}
      options={leadFormOptions(data)}
      t={{ lp: t.lp, lv: t.lv, lf: t.lf, enums: t.enums }}
    />
  );
}
