import { getDictionary } from "@/i18n/dictionaries";
import { load } from "@/lib/db/repo";
import { quoteTotal } from "@/lib/db/derive";
import { financeOptions } from "@/components/finance/options";
import { QuotesView } from "./quotes-view";

export default async function QuotesPage({ params }: PageProps<"/[lang]/admin/quotes">) {
  const { lang } = await params;
  const t = await getDictionary();
  const { data, now } = await load();
  const rows = data.quotes.map((q) => {
    const lead = q.leadId ? data.leads.find((l) => l.id === q.leadId) : undefined;
    const client = q.clientId ? data.clients.find((c) => c.id === q.clientId) : undefined;
    return { quote: q, to: client?.name ?? lead?.company ?? "", toKind: client ? ("client" as const) : ("lead" as const), total: quoteTotal(q) };
  });
  return <QuotesView lang={lang} now={now} rows={rows} options={financeOptions(data)} t={{ fn: t.fn, enums: t.enums }} />;
}
