import Link from "next/link";
import { ArrowDownRight, ArrowUpRight, Sparkles } from "lucide-react";
import { getDictionary } from "@/i18n/dictionaries";
import { fill } from "@/i18n/config";
import { load } from "@/lib/db/repo";
import { invoicePaid, invoiceStatus, invoiceTotal, isPast, isToday } from "@/lib/db/derive";
import { leadStages, type LeadSource } from "@/lib/db/types";
import { date, money, num, pct, relative } from "@/lib/format";
import { activityText, label } from "@/lib/labels";
import { defaultPeriod, isPeriod, range, within } from "@/lib/period";
import { CountUp } from "@/components/motion/count-up";
import { Avatar, Badge, Card, Progress } from "@/components/ui/kit";
import { FollowUps, MyTasks } from "./_dashboard/lists";

export default async function DashboardPage({ params, searchParams }: PageProps<"/[lang]/admin">) {
  const { lang } = await params;
  const sp = await searchParams;
  const t = await getDictionary();
  const { user, data, now } = await load();
  const period = isPeriod(sp.period) ? sp.period : defaultPeriod;
  const r = range(period, new Date(now));
  const d = t.dash;

  // ---- KPIs
  const leadsIn = (from: number, to: number) => data.leads.filter((l) => within(l.createdAt, from, to)).length;
  const newLeads = leadsIn(r.from, r.to);
  const newLeadsPrev = leadsIn(r.prevFrom, r.prevTo);

  const closedIn = (from: number, to: number) =>
    data.leads.filter((l) => (l.stage === "won" || l.stage === "lost") && within(l.stageChangedAt, from, to));
  const closed = closedIn(r.from, r.to);
  const won = closed.filter((l) => l.stage === "won").length;
  const winRate = closed.length ? (won / closed.length) * 100 : 0;
  const closedPrev = closedIn(r.prevFrom, r.prevTo);
  const winRatePrev = closedPrev.length ? (closedPrev.filter((l) => l.stage === "won").length / closedPrev.length) * 100 : 0;

  const open = data.leads.filter((l) => l.stage !== "won" && l.stage !== "lost");
  const pipeline = open.reduce((s, l) => s + l.value, 0);

  const paidIn = (from: number, to: number) => data.payments.filter((p) => within(p.date, from, to)).reduce((s, p) => s + p.amount, 0);
  const collected = paidIn(r.from, r.to);
  const collectedPrev = paidIn(r.prevFrom, r.prevTo);

  const unpaid = data.invoices
    .map((inv) => ({ inv, status: invoiceStatus(inv, data.payments, now), due: invoiceTotal(inv) - invoicePaid(inv, data.payments) }))
    .filter((x) => x.status === "sent" || x.status === "partial" || x.status === "overdue");
  const outstanding = unpaid.reduce((s, x) => s + x.due, 0);
  const overdue = unpaid.filter((x) => x.status === "overdue");
  const overdueAmount = overdue.reduce((s, x) => s + x.due, 0);

  const delta = (cur: number, prev: number) => (prev === 0 ? (cur > 0 ? 100 : 0) : ((cur - prev) / prev) * 100);

  // ---- Funnel: open deals by stage + won in period
  const funnel = leadStages
    .filter((s) => s !== "lost")
    .map((s) => ({ stage: s, count: s === "won" ? won : open.filter((l) => l.stage === s).length }));
  const funnelMax = Math.max(1, ...funnel.map((f) => f.count));

  // ---- Lead sources (leads created in the period). Top 3 get a color, the rest fold into "Other".
  const periodLeads = data.leads.filter((l) => within(l.createdAt, r.from, r.to));
  const bySource = new Map<LeadSource, number>();
  periodLeads.forEach((l) => bySource.set(l.source, (bySource.get(l.source) ?? 0) + 1));
  const ranked = [...bySource.entries()].sort((a, b) => b[1] - a[1]);
  const sourceColors = ["#087BFF", "#6938E8", "#13B8F6"];
  const sources = ranked.slice(0, 3).map(([source, count], i) => ({ key: source, name: label(t.enums, "source", source), count, color: sourceColors[i] }));
  const rest = ranked.slice(3).reduce((s, [, c]) => s + c, 0);
  if (rest) sources.push({ key: "import", name: d.other, count: rest, color: "#B4BCD0" });

  // ---- Lists
  const followUps = open
    .filter((l) => l.nextFollowUpAt && (isToday(l.nextFollowUpAt, new Date(now)) || isPast(l.nextFollowUpAt, now)))
    .sort((a, b) => a.nextFollowUpAt!.localeCompare(b.nextFollowUpAt!))
    .map((l) => ({ id: l.id, company: l.company, contactName: l.contactName, phone: l.phone, at: l.nextFollowUpAt!, overdue: !isToday(l.nextFollowUpAt, new Date(now)), stage: l.stage }));
  const myTasks = data.tasks
    .filter((x) => x.assigneeId === user.id && x.status !== "done" && x.dueDate && (isToday(x.dueDate, new Date(now)) || isPast(x.dueDate, now) || new Date(x.dueDate).getTime() - now < 3 * 86_400_000))
    .sort((a, b) => (a.dueDate ?? "").localeCompare(b.dueDate ?? ""))
    .map((x) => ({ id: x.id, title: x.title, dueDate: x.dueDate, priority: x.priority, overdue: isPast(x.dueDate, now) && !isToday(x.dueDate, new Date(now)), project: data.projects.find((p) => p.id === x.projectId)?.name ?? "" }));
  const dueToday = myTasks.filter((x) => isToday(x.dueDate, new Date(now)) || x.overdue).length;
  const projects = data.projects.filter((p) => p.stage !== "live" && p.stage !== "support").sort((a, b) => a.dueDate.localeCompare(b.dueDate));
  const activity = [...data.activities].sort((a, b) => b.at.localeCompare(a.at)).slice(0, 7);

  // ---- Collections by week (8 weeks)
  const week = 7 * 86_400_000;
  const weeks = Array.from({ length: 8 }, (_, i) => {
    const to = now - (7 - i) * week;
    const from = to - week;
    return { from, amount: paidIn(from, to + (i === 7 ? 86_400_000 : 0)) };
  });
  const weekMax = Math.max(1, ...weeks.map((w) => w.amount));

  // ---- Smart summary (simple rules now; an AI model later)
  const stuckQuotes = open.filter((l) => l.stage === "quote" && now - new Date(l.stageChangedAt).getTime() > 3 * 86_400_000).length;
  const untouched = open.filter((l) => l.stage === "new" && !l.lastContactAt).length;
  const insights = [
    ranked[0] && fill(d.insightSource, { source: label(t.enums, "source", ranked[0][0]), count: ranked[0][1] }),
    stuckQuotes > 0 && fill(d.insightQuotes, { count: stuckQuotes }),
    overdue.length > 0 ? fill(d.insightOverdue, { amount: money(overdueAmount, lang), count: overdue.length }) : d.insightAllGood,
    untouched > 0 && fill(d.insightStale, { count: untouched }),
  ].filter(Boolean) as string[];

  const hour = new Date(now).getHours();
  const greet = hour < 12 ? d.goodMorning : hour < 17 ? d.goodAfternoon : d.goodEvening;
  const firstName = user.name.split(" ")[0];
  const nameById = (id: string) => data.users.find((u) => u.id === id);

  return (
    <main className="p-6 flex flex-col gap-6">
      <div className="grid grid-cols-12 gap-6 items-stretch">
        <div className="col-span-12 xl:col-span-8 flex flex-col justify-center">
          <h2 className="font-headline text-headline-lg text-midnight-navy mb-1">{fill(greet, { name: firstName })}</h2>
          <p className="font-body text-body-md text-slate-gray">
            {fill(d.todayLine, { followUps: followUps.length, tasks: dueToday, unit: t.common.techSolutions })}
          </p>
        </div>
        <article className="col-span-12 xl:col-span-4 bg-royal-violet-container border border-royal-violet/30 rounded-md p-4 flex flex-col gap-2">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2 text-royal-violet">
              <Sparkles className="w-4 h-4" strokeWidth={2} aria-hidden="true" />
              <h3 className="font-label text-label-lg font-semibold">{d.smartSummary}</h3>
            </div>
            <span className="px-2 py-0.5 rounded-full bg-surface text-royal-violet font-label text-label-sm">AI</span>
          </div>
          <ul className="flex flex-col gap-1.5 text-body-sm text-midnight-navy">
            {insights.slice(0, 3).map((x) => (
              <li key={x} className="flex items-start gap-2">
                <span className="w-1.5 h-1.5 rounded-full bg-royal-violet mt-2 shrink-0" />
                <span>{x}</span>
              </li>
            ))}
          </ul>
        </article>
      </div>

      <section className="grid grid-cols-2 lg:grid-cols-3 xl:grid-cols-5 gap-4">
        <Kpi title={d.newLeads} value={num(newLeads)} change={delta(newLeads, newLeadsPrev)} note={d.vsPrevious} href={`/${lang}/admin/leads`} />
        <Kpi title={d.winRate} value={pct(winRate)} change={winRate - winRatePrev} changeIsPoints note={fill(d.closedDeals, { won, closed: closed.length })} />
        <Kpi title={d.pipelineValue} value={num(pipeline)} unit={t.common.egp} note={fill(d.openDeals, { count: open.length })} href={`/${lang}/admin/pipeline`} />
        <Kpi title={d.collected} value={num(collected)} unit={t.common.egp} change={delta(collected, collectedPrev)} note={d.vsPrevious} href={`/${lang}/admin/payments`} />
        <Kpi
          title={d.outstanding} value={num(outstanding)} unit={t.common.egp} danger={overdue.length > 0}
          badge={overdue.length > 0 ? <Badge tone="red">{fill(d.nOverdue, { count: overdue.length })}</Badge> : undefined}
          note={money(overdueAmount, lang) + " · " + d.overdue} href={`/${lang}/admin/invoices`}
        />
      </section>

      <section className="grid grid-cols-12 gap-6">
        <Card className="col-span-12 xl:col-span-7" title={d.funnel} action={<span className="font-label text-label-sm text-slate-gray">{d.funnelNote}</span>}>
          <ul className="flex flex-col gap-3">
            {funnel.map((f) => (
              <li key={f.stage}>
                <Link href={`/${lang}/admin/leads?stage=${f.stage}`} className="flex items-center gap-3 group" title={`${label(t.enums, "stage", f.stage)}: ${f.count}`}>
                  <span className="w-28 shrink-0 font-label text-label-sm text-midnight-navy">{label(t.enums, "stage", f.stage)}</span>
                  <span className="flex-1 h-7 bg-surface-subtle rounded overflow-hidden">
                    <span
                      className={`block h-full rounded-e sx-grow ${f.stage === "won" ? "bg-success" : "bg-electric-blue"} group-hover:opacity-85`}
                      style={{ width: `${Math.max(2, (f.count / funnelMax) * 100)}%` }}
                    />
                  </span>
                  <span className="w-10 text-end font-mono text-label-lg text-midnight-navy tabular-nums">{f.count}</span>
                </Link>
              </li>
            ))}
          </ul>
        </Card>

        <Card className="col-span-12 xl:col-span-5" title={d.leadSources}>
          {sources.length === 0 ? (
            <p className="text-body-sm text-slate-gray py-10 text-center">{d.noData}</p>
          ) : (
            <div className="flex items-center gap-6">
              <Donut parts={sources.map((s) => ({ value: s.count, color: s.color, label: `${s.name}: ${s.count}` }))} total={periodLeads.length} totalLabel={d.total} />
              <ul className="flex-1 flex flex-col gap-2.5">
                {sources.map((s) => (
                  <li key={s.name} className="flex items-center justify-between gap-3">
                    <span className="flex items-center gap-2 min-w-0">
                      <span className="w-2.5 h-2.5 rounded-sm shrink-0" style={{ background: s.color }} />
                      <span className="text-body-sm text-midnight-navy truncate">{s.name}</span>
                    </span>
                    <span className="font-mono text-label-lg text-midnight-navy tabular-nums">
                      {s.count} <span className="text-slate-gray">· {pct((s.count / periodLeads.length) * 100)}</span>
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </Card>
      </section>

      <section className="grid grid-cols-12 gap-6">
        <Card className="col-span-12 lg:col-span-6 xl:col-span-4" title={d.followUps} action={<Badge tone={followUps.some((f) => f.overdue) ? "red" : "blue"}>{followUps.length}</Badge>}>
          <FollowUps lang={lang} items={followUps.slice(0, 6)} t={d} stages={t.enums} />
          {followUps.length > 6 && (
            <Link href={`/${lang}/admin/leads?followUp=due`} className="block mt-3 text-center font-label text-label-sm text-electric-blue-text hover:underline">{d.viewAll} ({followUps.length})</Link>
          )}
        </Card>

        <Card
          className="col-span-12 lg:col-span-6 xl:col-span-4" title={d.activeProjects}
          action={<Link href={`/${lang}/admin/projects`} className="font-label text-label-sm text-electric-blue-text hover:underline">{d.viewAll}</Link>}
        >
          <ul className="flex flex-col gap-4">
            {projects.map((p) => {
              const client = data.clients.find((c) => c.id === p.clientId);
              const late = isPast(p.dueDate, now);
              return (
                <li key={p.id}>
                  <Link href={`/${lang}/admin/projects/${p.id}`} className="block group">
                    <div className="flex items-center justify-between gap-2 mb-1">
                      <span className="font-label text-label-lg text-midnight-navy truncate group-hover:text-electric-blue-text">{client?.name} · {p.name}</span>
                      <Badge tone="blue">{label(t.enums, "proj", p.stage)}</Badge>
                    </div>
                    <Progress value={p.progress} tone={late ? "red" : "blue"} />
                    <div className="flex items-center justify-between mt-1 text-label-sm text-slate-gray">
                      <span className="tabular-nums">{pct(p.progress)}</span>
                      <span className={late ? "text-danger-text" : ""}>{fill(d.dueIn, { when: relative(p.dueDate, lang, now) })}</span>
                    </div>
                  </Link>
                </li>
              );
            })}
          </ul>
        </Card>

        <Card className="col-span-12 xl:col-span-4" title={d.recentActivity}>
          <ol className="flex flex-col gap-3">
            {activity.map((a) => {
              const who = nameById(a.userId);
              const lead = data.leads.find((l) => l.id === a.leadId);
              const text = activityText(a, t.enums, lang);
              return (
                <li key={a.id} className="flex items-start gap-3">
                  <Avatar initials={who?.initials ?? "?"} />
                  <div className="min-w-0">
                    <p className="text-body-sm text-midnight-navy">
                      {lead && <Link href={`/${lang}/admin/leads/${lead.id}`} className="font-medium hover:underline">{lead.company}</Link>}
                      {lead && ": "}
                      {a.meta?.event ? text : <>{label(t.enums, "act", a.type)}: {text}</>}
                    </p>
                    <p className="text-label-sm text-slate-gray">{who?.name} · {relative(a.at, lang, now)}</p>
                  </div>
                </li>
              );
            })}
          </ol>
        </Card>
      </section>

      <section className="grid grid-cols-12 gap-6">
        <Card className="col-span-12 xl:col-span-8" title={d.collections}>
          <div className="flex items-end gap-3 h-48 pt-6" dir="ltr">
            {weeks.map((w, i) => (
              <div key={w.from} className="flex-1 h-full flex flex-col items-center justify-end gap-1.5 group relative">
                <span className={`font-mono text-label-sm tabular-nums ${w.amount ? "text-midnight-navy" : "text-slate-gray"} opacity-0 group-hover:opacity-100 ${i === 7 ? "opacity-100" : ""}`}>
                  {num(w.amount / 1000, w.amount % 1000 ? 1 : 0)}k
                </span>
                <div
                  className={`w-full max-w-12 rounded-t ${i === 7 ? "bg-electric-blue" : "bg-electric-blue/35 group-hover:bg-electric-blue/60"} sx-rise`}
                  style={{ height: `${Math.max(2, (w.amount / weekMax) * 100)}%` }}
                  title={`${fill(d.weekOf, { date: date(new Date(w.from).toISOString(), lang) })}: ${money(w.amount, lang)}`}
                />
                <span className="text-label-sm text-slate-gray whitespace-nowrap">{date(new Date(w.from).toISOString(), lang)}</span>
              </div>
            ))}
          </div>
        </Card>
        <Card className="col-span-12 xl:col-span-4" title={d.myTasks} action={<Link href={`/${lang}/admin/tasks`} className="font-label text-label-sm text-electric-blue-text hover:underline">{d.viewAll}</Link>}>
          <MyTasks lang={lang} items={myTasks} t={d} prio={t.enums} />
        </Card>
      </section>
    </main>
  );
}

function Kpi({
  title, value, unit, change, changeIsPoints, note, badge, danger, href,
}: {
  title: string; value: string; unit?: string; change?: number; changeIsPoints?: boolean; note?: string;
  badge?: React.ReactNode; danger?: boolean; href?: string;
}) {
  const up = (change ?? 0) >= 0;
  const body = (
    <article className="bg-surface border border-border-subtle rounded-md p-4 flex flex-col gap-2 h-full hover:border-border-strong transition-colors">
      <div className="flex items-center justify-between gap-2">
        <span className="font-label text-label-sm text-slate-gray">{title}</span>
        {badge ??
          (change !== undefined && (
            <span className={`inline-flex items-center gap-0.5 px-2 py-0.5 rounded-full font-mono text-label-sm tabular-nums ${up ? "bg-success-container text-success-text" : "bg-danger-container text-danger-text"}`} dir="ltr">
              {up ? <ArrowUpRight className="w-3 h-3" strokeWidth={2.5} aria-hidden="true" /> : <ArrowDownRight className="w-3 h-3" strokeWidth={2.5} aria-hidden="true" />}
              {num(Math.abs(change), Math.abs(change) < 10 && change % 1 ? 1 : 0)}{changeIsPoints ? "pt" : "%"}
            </span>
          ))}
      </div>
      <div className="flex items-baseline gap-1">
        <span className={`font-metric text-metric-lg tabular-nums ${danger ? "text-danger-text" : "text-midnight-navy"}`}><CountUp value={value} /></span>
        {unit && <span className="text-label-sm text-slate-gray">{unit}</span>}
      </div>
      {note && <span className="text-label-sm text-slate-gray truncate">{note}</span>}
    </article>
  );
  return href ? <Link href={href} className="block">{body}</Link> : body;
}

/** Donut with a 2px surface gap between segments and the total in the middle. */
function Donut({ parts, total, totalLabel }: { parts: { value: number; color: string; label: string }[]; total: number; totalLabel: string }) {
  const r = 52;
  const c = 2 * Math.PI * r;
  const sum = parts.reduce((s, p) => s + p.value, 0) || 1;
  const lengths = parts.map((p) => (p.value / sum) * c);
  const offsets = lengths.map((_, i) => lengths.slice(0, i).reduce((a, b) => a + b, 0));
  return (
    <svg viewBox="0 0 140 140" className="w-36 h-36 shrink-0 -rotate-90" role="img" aria-label={parts.map((p) => p.label).join(", ")}>
      <circle cx="70" cy="70" r={r} fill="none" stroke="#F1F5FA" strokeWidth="18" />
      {parts.map((p, i) => {
        const len = lengths[i];
        return (
          <circle
            key={p.label} cx="70" cy="70" r={r} fill="none" stroke={p.color} strokeWidth="18"
            strokeDasharray={`${Math.max(0, len - 2)} ${c}`} strokeDashoffset={-offsets[i]}
            className="hover:opacity-80 transition-opacity"
          >
            <title>{p.label}</title>
          </circle>
        );
      })}
      <g className="rotate-90 origin-center">
        <text x="70" y="68" textAnchor="middle" className="fill-midnight-navy font-metric" fontSize="24" fontWeight="700">{total}</text>
        <text x="70" y="86" textAnchor="middle" className="fill-slate-gray" fontSize="11">{totalLabel}</text>
      </g>
    </svg>
  );
}
