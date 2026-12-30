import { getDictionary } from "@/i18n/dictionaries";
import { load } from "@/lib/db/repo";
import { invoicePaid, invoiceStatus, invoiceTotal } from "@/lib/db/derive";
import { Empty } from "@/components/ui/kit";
import { financeOptions } from "@/components/finance/options";
import { InvoiceDetail } from "./invoice-detail";

export default async function InvoicePage({ params }: PageProps<"/[lang]/admin/invoices/[invoiceId]">) {
  const { lang, invoiceId } = await params;
  const t = await getDictionary();
  const { data, now } = await load();
  const invoice = data.invoices.find((i) => i.id === invoiceId);
  if (!invoice) return <main className="p-6"><Empty title={t.fn.notFound} /></main>;
  const client = data.clients.find((c) => c.id === invoice.clientId);
  const project = data.projects.find((p) => p.id === invoice.projectId);
  return (
    <InvoiceDetail lang={lang} invoice={invoice} total={invoiceTotal(invoice)} paid={invoicePaid(invoice, data.payments)} status={invoiceStatus(invoice, data.payments, now)}
      client={{ id: client?.id ?? "", name: client?.name ?? "", contact: client?.contactName ?? "", phone: client?.phone ?? "" }}
      project={project ? { id: project.id, name: project.name } : null}
      payments={data.payments.filter((p) => p.invoiceId === invoice.id)}
      options={financeOptions(data)} t={{ fn: t.fn, enums: t.enums }} />
  );
}
