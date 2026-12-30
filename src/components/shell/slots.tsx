import { load } from "@/lib/db/repo";
import type { Dictionary } from "@/i18n/dictionaries";
import { Sidebar } from "./sidebar";
import { Header, type SearchItem } from "./header";

/** Server parts of the shell: they read the session and the database, so they render inside <Suspense>. */
export async function SidebarSlot({ lang, t }: { lang: string; t: Dictionary["common"] }) {
  const { user, data } = await load();
  const open = data.leads.filter((l) => l.stage !== "won" && l.stage !== "lost").length;
  const consultations = data.leads.filter((l) => l.source === "website" && l.stage === "new").length;
  const todo = data.tasks.filter((x) => x.status !== "done" && x.assigneeId === user.id).length;
  return (
    <Sidebar
      lang={lang}
      t={t}
      user={{ name: user.name, initials: user.initials, role: user.role }}
      counts={{ "/leads": open, "/tasks": todo, "/website/consultations": consultations }}
    />
  );
}

export async function HeaderSlot({ lang, t, titles }: { lang: string; t: Dictionary["common"]; titles: Record<string, string> }) {
  const { user, data } = await load();
  const clientName = (id: string | null) => data.clients.find((c) => c.id === id)?.name ?? "";
  const search: SearchItem[] = [
    ...data.leads.map((l) => ({ type: "lead" as const, label: l.company, sub: `${l.contactName} · ${l.phone}`, href: `/leads/${l.id}` })),
    ...data.clients.map((c) => ({ type: "client" as const, label: c.name, sub: `${c.contactName} · ${c.phone}`, href: `/clients/${c.id}` })),
    ...data.projects.map((p) => ({ type: "project" as const, label: p.name, sub: clientName(p.clientId), href: `/projects/${p.id}` })),
    ...data.invoices.map((i) => ({ type: "invoice" as const, label: i.number, sub: clientName(i.clientId), href: `/invoices/${i.id}` })),
    ...data.quotes.map((q) => ({
      type: "quote" as const, label: q.number,
      sub: q.clientId ? clientName(q.clientId) : data.leads.find((l) => l.id === q.leadId)?.company ?? "",
      href: `/quotes/${q.id}`,
    })),
  ];
  const notifications = [...data.notifications].sort((a, b) => b.at.localeCompare(a.at));
  return <Header lang={lang} t={t} role={user.role} titles={titles} search={search} notifications={notifications} />;
}
