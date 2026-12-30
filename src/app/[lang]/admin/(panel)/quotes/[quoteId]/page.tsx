import { getDictionary } from "@/i18n/dictionaries";
import { load } from "@/lib/db/repo";
import { quoteTotal } from "@/lib/db/derive";
import { Empty } from "@/components/ui/kit";
import { financeOptions } from "@/components/finance/options";
import { QuoteDetail } from "./quote-detail";

export default async function QuotePage({ params }: PageProps<"/[lang]/admin/quotes/[quoteId]">) {
  const { lang, quoteId } = await params;
  const t = await getDictionary();
  const { data, now } = await load();
  const quote = data.quotes.find((q) => q.id === quoteId);
  if (!quote) return <main className="p-6"><Empty title={t.fn.notFound} /></main>;
  const lead = quote.leadId ? data.leads.find((l) => l.id === quote.leadId) : undefined;
  const client = quote.clientId ? data.clients.find((c) => c.id === quote.clientId) : undefined;
  const invoice = data.invoices.find((i) => i.notes.includes(quote.number));
  return (
    <QuoteDetail lang={lang} now={now} quote={quote} total={quoteTotal(quote)}
      party={{ name: client?.name ?? lead?.company ?? "", contact: client?.contactName ?? lead?.contactName ?? "", phone: client?.phone ?? lead?.phone ?? "", href: client ? `/clients/${client.id}` : lead ? `/leads/${lead.id}` : "" }}
      invoiceId={invoice?.id ?? null} options={financeOptions(data)} t={{ fn: t.fn, enums: t.enums }} />
  );
}
