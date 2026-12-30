import { getDictionary } from "@/i18n/dictionaries";
import { load } from "@/lib/db/repo";
import { SettingsView } from "./settings-view";

export default async function SettingsPage({ params }: PageProps<"/[lang]/admin/settings">) {
  const { lang } = await params;
  const t = await getDictionary();
  const { user, data } = await load();
  return <SettingsView lang={lang} me={user.id} isAdmin={user.role === "admin"} settings={data.settings} users={data.users} units={data.units} t={{ st: t.st }} />;
}
