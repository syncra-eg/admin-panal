import { getDictionary } from "@/i18n/dictionaries";
import { load } from "@/lib/db/repo";
import { invoicePaid, invoiceStatus, invoiceTotal } from "@/lib/db/derive";
import { ClientsView } from "./clients-view";

export default async function ClientsPage({ params }: PageProps<"/[lang]/admin/clients">) {
  const { lang } = await params;
  const t = await getDictionary();
  const { data, now } = await load();
  const rows = data.clients.map((c) => {
    const invs = data.invoices.filter((i) => i.clientId === c.id && invoiceStatus(i, data.payments, now) !== "draft");
    const billed = invs.reduce((s, i) => s + invoiceTotal(i), 0);
    const paid = invs.reduce((s, i) => s + invoicePaid(i, data.payments), 0);
    return {
      client: c,
      projects: data.projects.filter((p) => p.clientId === c.id).length,
      billed,
      due: billed - paid,
      overdue: invs.some((i) => invoiceStatus(i, data.payments, now) === "overdue"),
    };
  });
  return <ClientsView lang={lang} rows={rows} t={{ cl: t.cl, enums: t.enums, lv: t.lv }} />;
}
