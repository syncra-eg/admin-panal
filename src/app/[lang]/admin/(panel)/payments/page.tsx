import { getDictionary } from "@/i18n/dictionaries";
import { load } from "@/lib/db/repo";
import { PaymentsView } from "./payments-view";

export default async function PaymentsPage({ params }: PageProps<"/[lang]/admin/payments">) {
  const { lang } = await params;
  const t = await getDictionary();
  const { data, now } = await load();
  const rows = data.payments.map((p) => {
    const inv = data.invoices.find((i) => i.id === p.invoiceId);
    return { payment: p, invoiceNumber: inv?.number ?? "", client: data.clients.find((c) => c.id === inv?.clientId)?.name ?? "" };
  }).sort((a, b) => b.payment.date.localeCompare(a.payment.date));
  return <PaymentsView lang={lang} now={now} rows={rows} t={{ fn: t.fn, enums: t.enums }} />;
}
