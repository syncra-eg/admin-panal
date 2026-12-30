import { getDictionary } from "@/i18n/dictionaries";
import { load } from "@/lib/db/repo";
import { leadFormOptions } from "@/components/leads/options";
import { LeadsView } from "./leads-view";

export default async function LeadsPage({ params }: PageProps<"/[lang]/admin/leads">) {
  const { lang } = await params;
  const t = await getDictionary();
  const { user, data, now } = await load();

  return (
    <LeadsView
      lang={lang}
      now={now}
      me={user.id}
      leads={data.leads}
      users={data.users.map((u) => ({ id: u.id, name: u.name, initials: u.initials }))}
      options={leadFormOptions(data)}
      t={{ lv: t.lv, lf: t.lf, enums: t.enums }}
    />
  );
}
