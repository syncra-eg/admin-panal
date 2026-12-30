import Link from "next/link";
import { Building2, ExternalLink, FolderOpen, Mail, MapPin, Phone } from "lucide-react";
import { getDictionary } from "@/i18n/dictionaries";
import { load } from "@/lib/db/repo";
import { invoicePaid, invoiceStatus, invoiceTotal } from "@/lib/db/derive";
import { dateLong, money, pct, relative } from "@/lib/format";
import { activityText, label } from "@/lib/labels";
import { invoiceTone, projectTone } from "@/lib/tones";
import { Badge, Card, Empty, Progress } from "@/components/ui/kit";
import { ClientActions } from "./client-actions";

export default async function ClientPage({ params }: PageProps<"/[lang]/admin/clients/[clientId]">) {
  const { lang, clientId } = await params;
  const t = await getDictionary();
  const { cl, enums } = t;
  const { data, now } = await load();
  const c = data.clients.find((x) => x.id === clientId);
  if (!c) return <main className="p-6"><Empty title={cl.notFound} /></main>;

  const projects = data.projects.filter((p) => p.clientId === c.id);
  const invoices = data.invoices.filter((i) => i.clientId === c.id).map((i) => ({ inv: i, status: invoiceStatus(i, data.payments, now), total: invoiceTotal(i), paid: invoicePaid(i, data.payments) }));
  const billed = invoices.filter((x) => x.status !== "draft").reduce((s, x) => s + x.total, 0);
  const paid = invoices.reduce((s, x) => s + x.paid, 0);
  const activity = data.activities.filter((a) => a.clientId === c.id || (c.leadId && a.leadId === c.leadId)).sort((a, b) => b.at.localeCompare(a.at)).slice(0, 12);
  const lead = data.leads.find((l) => l.id === c.leadId);
  const base = `/${lang}/admin`;

  return (
    <main className="p-6 flex flex-col gap-6">
      <section className="bg-surface border border-border-subtle rounded-md p-5 flex items-start justify-between gap-4 flex-wrap">
        <div className="flex items-center gap-4">
          <span className="w-14 h-14 rounded-md bg-electric-blue-container text-electric-blue-text flex items-center justify-center"><Building2 className="w-7 h-7" strokeWidth={2} /></span>
          <div>
            <div className="flex items-center gap-2"><h2 className="font-headline text-headline-lg">{c.name}</h2><Badge tone={c.status === "active" ? "green" : c.status === "paused" ? "amber" : "gray"}>{label(enums, "client", c.status)}</Badge></div>
            <p className="text-body-sm text-slate-gray flex flex-wrap gap-x-4 gap-y-1 mt-1">
              {c.contactName && <span>{c.contactName}</span>}
              {c.phone && <a href={`tel:${c.phone.replace(/\s/g, "")}`} className="inline-flex items-center gap-1 hover:text-electric-blue-text" dir="ltr"><Phone className="w-3.5 h-3.5" />{c.phone}</a>}
              {c.email && <a href={`mailto:${c.email}`} className="inline-flex items-center gap-1 hover:text-electric-blue-text"><Mail className="w-3.5 h-3.5" />{c.email}</a>}
              {c.city && <span className="inline-flex items-center gap-1"><MapPin className="w-3.5 h-3.5" />{c.city}</span>}
            </p>
            {lead && <p className="text-label-sm text-slate-gray mt-1">{cl.fromLead}: <Link href={`${base}/leads/${lead.id}`} className="text-electric-blue-text hover:underline">{lead.company}</Link></p>}
          </div>
        </div>
        <ClientActions lang={lang} client={c} t={{ cl, enums }} />
      </section>

      <section className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {[[cl.totalBilled, billed, ""], [cl.totalPaid, paid, "text-success-text"], [cl.balance, billed - paid, billed - paid > 0 ? "text-danger-text" : ""]].map(([l, v, tone]) => (
          <article key={String(l)} className="bg-surface border border-border-subtle rounded-md p-4">
            <p className="text-label-sm text-slate-gray">{l}</p>
            <p className={`font-metric text-metric-lg tabular-nums ${tone}`}>{money(Number(v), lang)}</p>
          </article>
        ))}
      </section>

      <div className="grid grid-cols-12 gap-6 items-start">
        <div className="col-span-12 xl:col-span-8 flex flex-col gap-6">
          <Card title={cl.projects} action={<Link href={`${base}/projects?new=1&client=${c.id}`} className="font-label text-label-sm text-electric-blue-text hover:underline">{cl.newProject}</Link>}>
            {projects.length === 0 ? <p className="text-body-sm text-slate-gray">{cl.noProjects}</p> : (
              <ul className="flex flex-col gap-4">
                {projects.map((p) => (
                  <li key={p.id}>
                    <Link href={`${base}/projects/${p.id}`} className="block group">
                      <div className="flex items-center justify-between gap-2 mb-1.5">
                        <span className="font-label text-label-lg group-hover:text-electric-blue-text">{p.name}</span>
                        <span className="flex items-center gap-2"><span className="font-mono text-label-sm tabular-nums text-slate-gray">{money(p.value, lang)}</span><Badge tone={projectTone[p.stage]}>{label(enums, "proj", p.stage)}</Badge></span>
                      </div>
                      <Progress value={p.progress} />
                      <p className="text-label-sm text-slate-gray mt-1">{pct(p.progress)} · {dateLong(p.dueDate, lang)}</p>
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </Card>
          <Card title={cl.invoices} action={<Link href={`${base}/invoices?new=1&client=${c.id}`} className="font-label text-label-sm text-electric-blue-text hover:underline">{cl.newInvoice}</Link>}>
            {invoices.length === 0 ? <p className="text-body-sm text-slate-gray">{cl.noInvoices}</p> : (
              <table className="w-full text-body-sm">
                <tbody className="divide-y divide-border-subtle">
                  {invoices.map(({ inv, status, total, paid: p }) => (
                    <tr key={inv.id}>
                      <td className="py-2.5"><Link href={`${base}/invoices/${inv.id}`} className="font-mono hover:text-electric-blue-text">{inv.number}</Link></td>
                      <td className="py-2.5 text-slate-gray">{inv.items[0]?.description}</td>
                      <td className="py-2.5 text-slate-gray whitespace-nowrap">{dateLong(inv.dueDate, lang)}</td>
                      <td className="py-2.5 text-end font-mono tabular-nums whitespace-nowrap">{money(total, lang)}{p > 0 && p < total && <span className="block text-label-sm text-slate-gray">{money(p, lang)}</span>}</td>
                      <td className="py-2.5 text-end"><Badge tone={invoiceTone[status]}>{label(enums, "inv", status)}</Badge></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </Card>
        </div>
        <div className="col-span-12 xl:col-span-4 flex flex-col gap-6">
          <Card title={cl.files}>
            {c.driveUrl ? (
              <a href={c.driveUrl} target="_blank" rel="noreferrer" className="flex items-center gap-3 p-3 rounded border border-border-subtle hover:border-electric-blue">
                <FolderOpen className="w-5 h-5 text-warning" strokeWidth={2} />
                <span className="flex-1 font-label text-label-lg">{cl.openDrive}</span>
                <ExternalLink className="w-4 h-4 text-slate-gray" />
              </a>
            ) : <p className="text-body-sm text-slate-gray">{cl.noDrive}</p>}
          </Card>
          <Card title={cl.activity}>
            <ol className="flex flex-col gap-3">
              {activity.map((a) => (
                <li key={a.id} className="text-body-sm">
                  <p>{a.meta?.event ? activityText(a, enums, lang) : <><span className="font-medium">{label(enums, "act", a.type)}: </span>{a.text || "—"}</>}</p>
                  <p className="text-label-sm text-slate-gray">{relative(a.at, lang, now)}</p>
                </li>
              ))}
            </ol>
            {activity.length === 0 && <p className="text-body-sm text-slate-gray">{t.lp.noActivity}</p>}
          </Card>
        </div>
      </div>
    </main>
  );
}
