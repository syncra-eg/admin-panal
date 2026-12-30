import { getDictionary } from "@/i18n/dictionaries";
import { load } from "@/lib/db/repo";
import { leadFormOptions } from "@/components/leads/options";
import { Board } from "./board";

export default async function PipelinePage({ params }: PageProps<"/[lang]/admin/pipeline">) {
  const { lang } = await params;
  const t = await getDictionary();
  const { user, data, now } = await load();
  return (
    <Board
      lang={lang}
      now={now}
      me={user.id}
      leads={data.leads}
      users={data.users.map((u) => ({ id: u.id, name: u.name, initials: u.initials }))}
      services={data.services.map((s) => ({ id: s.id, name: s.name }))}
      options={leadFormOptions(data)}
      t={{ pl: t.pl, lp: t.lp, lv: t.lv, lf: t.lf, enums: t.enums }}
    />
  );
}
