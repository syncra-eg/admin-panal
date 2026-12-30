import { getDictionary } from "@/i18n/dictionaries";
import { load } from "@/lib/db/repo";
import { invoicePaid, invoiceStatus, invoiceTotal } from "@/lib/db/derive";
import { financeOptions } from "@/components/finance/options";
import { InvoicesView } from "./invoices-view";

export default async function InvoicesPage({ params }: PageProps<"/[lang]/admin/invoices">) {
  const { lang } = await params;
  const t = await getDictionary();
  const { data, now } = await load();
  const rows = data.invoices.map((inv) => {
    const total = invoiceTotal(inv);
    const paid = invoicePaid(inv, data.payments);
    return {
      invoice: inv, total, paid, status: invoiceStatus(inv, data.payments, now),
      client: data.clients.find((c) => c.id === inv.clientId)?.name ?? "",
      project: data.projects.find((p) => p.id === inv.projectId)?.name ?? "",
    };
  });
  const month = new Date(now); month.setDate(1); month.setHours(0, 0, 0, 0);
  const collectedMonth = data.payments.filter((p) => new Date(p.date) >= month).reduce((s, p) => s + p.amount, 0);
  return <InvoicesView lang={lang} now={now} rows={rows} collectedMonth={collectedMonth} options={financeOptions(data)} t={{ fn: t.fn, enums: t.enums }} />;
}
