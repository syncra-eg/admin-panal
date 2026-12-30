import { getDictionary } from "@/i18n/dictionaries";
import { load } from "@/lib/db/repo";
import { Importer } from "./importer";

export default async function ImportPage({ params }: PageProps<"/[lang]/admin/leads/import">) {
  const { lang } = await params;
  const t = await getDictionary();
  const { user, data, now } = await load();
  return (
    <Importer
      lang={lang}
      now={now}
      me={user.id}
      existing={data.leads.map((l) => ({ id: l.id, company: l.company, phone: l.phone, city: l.city }))}
      users={data.users.filter((u) => u.role !== "automation").map((u) => ({ id: u.id, name: u.name }))}
      tags={data.settings.tags}
      history={data.imports.map((b) => ({ ...b, userName: data.users.find((u) => u.id === b.userId)?.name ?? "" }))}
      t={{ imp: t.imp, enums: t.enums }}
    />
  );
}
