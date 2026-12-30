import { getDictionary } from "@/i18n/dictionaries";
import { fill } from "@/i18n/config";
import { load } from "@/lib/db/repo";
import { invoiceTotal } from "@/lib/db/derive";
import { leadSources, leadStages } from "@/lib/db/types";
import { money, num, pct } from "@/lib/format";
import { label } from "@/lib/labels";
import { defaultPeriod, isPeriod, periodLabelKey, range, within } from "@/lib/period";
import { Avatar, Card } from "@/components/ui/kit";
import { ArrowDownRight, ArrowUpRight } from "lucide-react";
import { ExportButton, MoneyChart } from "./charts";

const day = 86_400_000;

export default async function ReportsPage({ params, searchParams }: PageProps<"/[lang]/admin/reports">) {
  const { lang } = await params;
  const sp = await searchParams;
  const t = await getDictionary();
  const rp = t.rp;
  const { data, now } = await load();
  const period = isPeriod(sp.period) ? sp.period : defaultPeriod;
  const r = range(period, new Date(now));

  // ---- KPIs (this period vs the one before)
  const stats = (from: number, to: number) => {
    const created = data.leads.filter((l) => within(l.createdAt, from, to));
    const closed = data.leads.filter((l) => (l.stage === "won" || l.stage === "lost") && within(l.stageChangedAt, from, to));
    const won = closed.filter((l) => l.stage === "won");
    const wonValue = won.reduce((s, l) => s + l.value, 0);
    const collected = data.payments.filter((p) => within(p.date, from, to)).reduce((s, p) => s + p.amount, 0);
    const days = won.map((l) => (new Date(l.stageChangedAt).getTime() - new Date(l.createdAt).getTime()) / day);
    return {
      created: created.length, won: won.length, wonValue, collected,
      winRate: closed.length ? (won.length / closed.length) * 100 : 0,
      avgDeal: won.length ? wonValue / won.length : 0,
      avgClose: days.length ? days.reduce((a, b) => a + b, 0) / days.length : 0,
    };
  };
  const cur = stats(r.from, r.to);
  const prev = stats(r.prevFrom, r.prevTo);
  const kpis = [
    { label: rp.newLeads, value: num(cur.created), delta: cur.created - prev.created, fmt: (n: number) => num(n) },
    { label: rp.won, value: `${num(cur.won)} · ${money(cur.wonValue, lang)}`, delta: cur.won - prev.won, fmt: (n: number) => num(n) },
    { label: rp.winRate, value: pct(cur.winRate), delta: cur.winRate - prev.winRate, fmt: (n: number) => `${Math.round(n)}pt` },
    { label: rp.collected, value: money(cur.collected, lang), delta: cur.collected - prev.collected, fmt: (n: number) => money(n, lang) },
    { label: rp.avgDeal, value: money(Math.round(cur.avgDeal), lang), delta: cur.avgDeal - prev.avgDeal, fmt: (n: number) => money(Math.round(n), lang) },
    { label: rp.avgClose, value: cur.avgClose ? num(Math.round(cur.avgClose)) : "—", delta: -(cur.avgClose - prev.avgClose), fmt: (n: number) => num(Math.round(n)) },
  ];

  // ---- Sources (leads created in the period)
  const created = data.leads.filter((l) => within(l.createdAt, r.from, r.to));
  const sources = leadSources
    .map((s) => ({ s, n: created.filter((l) => l.source === s).length, won: created.filter((l) => l.source === s && l.stage === "won").length }))
    .filter((x) => x.n > 0).sort((a, b) => b.n - a.n);
  const maxSource = Math.max(1, ...sources.map((x) => x.n));

  // ---- Funnel: how far each new lead got (lost deals count as contacted)
  const funnelStages = leadStages.filter((s) => s !== "lost");
  const reached = (s: (typeof funnelStages)[number]) =>
    created.filter((l) => (l.stage === "lost" ? 1 : funnelStages.indexOf(l.stage as (typeof funnelStages)[number])) >= funnelStages.indexOf(s)).length;
  const funnel = funnelStages.map((s) => ({ s, n: reached(s) }));

  // ---- Money per month (last 6)
  const months = Array.from({ length: 6 }, (_, i) => {
    const d = new Date(now); d.setDate(1); d.setHours(0, 0, 0, 0); d.setMonth(d.getMonth() - (5 - i));
    const end = new Date(d); end.setMonth(end.getMonth() + 1);
    return {
      label: d.toLocaleDateString(lang === "ar" ? "ar-EG-u-nu-latn" : "en-GB", { month: "short" }),
      invoiced: data.invoices.filter((x) => x.sent && within(x.issueDate, d.getTime(), end.getTime())).reduce((s, x) => s + invoiceTotal(x), 0),
      collected: data.payments.filter((p) => within(p.date, d.getTime(), end.getTime())).reduce((s, p) => s + p.amount, 0),
    };
  });

  // ---- Lost reasons
  const lost = data.leads.filter((l) => l.stage === "lost");
  const reasons = Array.from(new Set(lost.map((l) => l.lostReason || "—"))).map((x) => ({ x, n: lost.filter((l) => (l.lostReason || "—") === x).length })).sort((a, b) => b.n - a.n);
  const maxReason = Math.max(1, ...reasons.map((x) => x.n));

  // ---- Team
  const team = data.users.filter((u) => u.active).map((u) => {
    const mine = data.leads.filter((l) => l.ownerId === u.id);
    const closed = mine.filter((l) => (l.stage === "won" || l.stage === "lost") && within(l.stageChangedAt, r.from, r.to));
    const won = closed.filter((l) => l.stage === "won");
    return {
      u, open: mine.filter((l) => l.stage !== "won" && l.stage !== "lost").length, won: won.length,
      wonValue: won.reduce((s, l) => s + l.value, 0), rate: closed.length ? (won.length / closed.length) * 100 : null,
      tasks: data.tasks.filter((x) => x.assigneeId === u.id && x.status === "done").length,
    };
  });

  // ---- Services
  const services = data.services.map((s) => {
    const leads = data.leads.filter((l) => l.serviceId === s.id);
    const won = leads.filter((l) => l.stage === "won");
    return { s, leads: leads.length, won: won.length, value: won.reduce((a, l) => a + l.value, 0) };
  }).filter((x) => x.leads > 0).sort((a, b) => b.value - a.value);

  const csv: (string | number)[][] = [
    [rp.period.replace("{period}", t.common[periodLabelKey[period]])],
    ...kpis.map((k) => [k.label, k.value]),
    [],
    [rp.bySource, rp.leads, rp.wonCount], ...sources.map((x) => [label(t.enums, "source", x.s), x.n, x.won]),
    [],
    [rp.month, rp.invoiced, rp.collected], ...months.map((m) => [m.label, m.invoiced, m.collected]),
    [],
    [rp.member, rp.openLeads, rp.wonCount, rp.wonValue, rp.winRate, rp.tasksDone], ...team.map((x) => [x.u.name, x.open, x.won, x.wonValue, x.rate === null ? "" : Math.round(x.rate), x.tasks]),
  ];

  const bar = "h-2.5 rounded-e-[4px] bg-electric-blue";
  return (
    <main className="p-6 flex flex-col gap-6">
      <div className="flex items-center justify-between">
        <p className="text-body-sm text-slate-gray">{fill(rp.period, { period: t.common[periodLabelKey[period]] })} · {rp.vsPrev}</p>
        <ExportButton rows={csv} name={`report-${period}.csv`} label={rp.export} />
      </div>

      <section className="grid grid-cols-2 lg:grid-cols-3 2xl:grid-cols-6 gap-4">
        {kpis.map((k) => {
          const up = k.delta > 0; const flat = Math.abs(k.delta) < 0.5;
          return (
            <div key={k.label} className="bg-surface border border-border-subtle rounded-md p-4">
              <p className="text-label-sm text-slate-gray">{k.label}</p>
              <p className="font-metric text-metric-md tabular-nums mt-1 truncate">{k.value}</p>
              {!flat && <p className={`mt-1 inline-flex items-center gap-0.5 text-label-sm ${up ? "text-success-text" : "text-danger-text"}`}>{up ? <ArrowUpRight className="w-3.5 h-3.5" /> : <ArrowDownRight className="w-3.5 h-3.5" />}{k.fmt(Math.abs(k.delta))}</p>}
            </div>
          );
        })}
      </section>

      <div className="grid grid-cols-12 gap-6">
        <Card className="col-span-12 xl:col-span-6" title={rp.bySource}>
          <p className="text-label-sm text-slate-gray -mt-1 mb-4">{rp.bySourceSub}</p>
          {sources.length === 0 ? <p className="text-body-sm text-slate-gray">{rp.noData}</p> : (
            <ul className="flex flex-col gap-3">
              {sources.map((x) => (
                <li key={x.s} className="grid grid-cols-[120px_1fr_96px] items-center gap-3 text-body-sm" title={`${x.n} · ${fill(rp.wonOf, { won: x.won })}`}>
                  <span className="truncate">{label(t.enums, "source", x.s)}</span>
                  <span className="h-2.5 bg-surface-subtle rounded-e-[4px]"><span className={`block ${bar}`} style={{ width: `${(x.n / maxSource) * 100}%` }} /></span>
                  <span className="text-end font-mono tabular-nums">{x.n}<span className="text-slate-gray text-label-sm"> · {fill(rp.wonOf, { won: x.won })}</span></span>
                </li>
              ))}
            </ul>
          )}
        </Card>

        <Card className="col-span-12 xl:col-span-6" title={rp.funnel}>
          <p className="text-label-sm text-slate-gray -mt-1 mb-4">{rp.funnelSub}</p>
          {funnel[0].n === 0 ? <p className="text-body-sm text-slate-gray">{rp.noData}</p> : (
            <ol className="flex flex-col gap-3">
              {funnel.map((x, i) => (
                <li key={x.s} className="grid grid-cols-[120px_1fr_110px] items-center gap-3 text-body-sm">
                  <span className="truncate">{label(t.enums, "stage", x.s)}</span>
                  <span className="h-2.5 bg-surface-subtle rounded-e-[4px]"><span className={`block ${bar}`} style={{ width: `${(x.n / funnel[0].n) * 100}%` }} /></span>
                  <span className="text-end font-mono tabular-nums">{x.n}{i > 0 && <span className="text-slate-gray text-label-sm"> · {funnel[i - 1].n ? pct((x.n / funnel[i - 1].n) * 100) : "—"}</span>}</span>
                </li>
              ))}
            </ol>
          )}
        </Card>

        <Card className="col-span-12 xl:col-span-7" title={rp.money}>
          <MoneyChart months={months} lang={lang} t={{ sub: rp.moneySub, invoiced: rp.invoiced, collected: rp.collected, month: rp.month, showTable: rp.showTable, showChart: rp.showChart }} />
        </Card>

        <Card className="col-span-12 xl:col-span-5" title={rp.lost}>
          <p className="text-label-sm text-slate-gray -mt-1 mb-4">{rp.lostSub}</p>
          {reasons.length === 0 ? <p className="text-body-sm text-slate-gray">{rp.noLost}</p> : (
            <ul className="flex flex-col gap-3">
              {reasons.map((x) => (
                <li key={x.x} className="grid grid-cols-[1fr_1fr_40px] items-center gap-3 text-body-sm">
                  <span className="truncate">{x.x}</span>
                  <span className="h-2.5 bg-surface-subtle rounded-e-[4px]"><span className="block h-2.5 rounded-e-[4px] bg-slate-gray" style={{ width: `${(x.n / maxReason) * 100}%` }} /></span>
                  <span className="text-end font-mono tabular-nums">{x.n}</span>
                </li>
              ))}
            </ul>
          )}
        </Card>

        <Card className="col-span-12 xl:col-span-7" title={rp.team} bodyClassName="p-0">
          <table className="w-full text-body-sm">
            <thead className="border-y border-border-subtle bg-surface-subtle"><tr>
              {[rp.member, rp.openLeads, rp.wonCount, rp.wonValue, rp.winRate, rp.tasksDone].map((h, i) => <th key={h} className={`px-5 py-2.5 font-label text-label-sm text-slate-gray ${i ? "text-end" : "text-start"}`}>{h}</th>)}
            </tr></thead>
            <tbody className="divide-y divide-border-subtle">
              {team.map((x) => (
                <tr key={x.u.id}>
                  <td className="px-5 py-3"><span className="inline-flex items-center gap-2 whitespace-nowrap"><Avatar initials={x.u.initials} className="w-7 h-7" />{x.u.name}</span></td>
                  <td className="px-5 py-3 text-end font-mono tabular-nums">{x.open}</td>
                  <td className="px-5 py-3 text-end font-mono tabular-nums">{x.won}</td>
                  <td className="px-5 py-3 text-end font-mono tabular-nums whitespace-nowrap">{money(x.wonValue, lang)}</td>
                  <td className="px-5 py-3 text-end font-mono tabular-nums">{x.rate === null ? "—" : pct(x.rate)}</td>
                  <td className="px-5 py-3 text-end font-mono tabular-nums">{x.tasks}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </Card>

        <Card className="col-span-12 xl:col-span-5" title={rp.services} bodyClassName="p-0">
          <table className="w-full text-body-sm">
            <thead className="border-y border-border-subtle bg-surface-subtle"><tr>
              {[rp.service, rp.leads, rp.wonCount, rp.wonValue].map((h, i) => <th key={h} className={`px-5 py-2.5 font-label text-label-sm text-slate-gray ${i ? "text-end" : "text-start"}`}>{h}</th>)}
            </tr></thead>
            <tbody className="divide-y divide-border-subtle">
              {services.map((x) => (
                <tr key={x.s.id}>
                  <td className="px-5 py-3">{x.s.name}</td>
                  <td className="px-5 py-3 text-end font-mono tabular-nums">{x.leads}</td>
                  <td className="px-5 py-3 text-end font-mono tabular-nums">{x.won}</td>
                  <td className="px-5 py-3 text-end font-mono tabular-nums whitespace-nowrap">{money(x.value, lang)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </Card>
      </div>
    </main>
  );
}
