"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useOptimistic, useState, useTransition } from "react";
import {
  Building2, CalendarClock, Check, FileText, Globe, Mail, MapPin, MessageCircle, Pencil, Phone, Plus,
  Sparkles, StickyNote, Tag, Trash2, Users, Video, X,
} from "lucide-react";
import type { Dictionary } from "@/i18n/dictionaries";
import { fill } from "@/i18n/config";
import { convertLead, deleteActivity, deleteLeads, logActivity, moveLead, restoreLeads, setFollowUp } from "@/lib/actions/leads";
import { createTask, setTaskStatus } from "@/lib/actions/tasks";
import { leadStages, type Activity, type ActivityType, type Lead, type LeadStage, type Task } from "@/lib/db/types";
import { date, dateLong, money, relative, time } from "@/lib/format";
import { activityText, label } from "@/lib/labels";
import { quoteTone, stageTone } from "@/lib/tones";
import { Avatar, Badge, Button, Card, Select, Textarea } from "@/components/ui/kit";
import { Dialog } from "@/components/ui/dialog";
import { useToast } from "@/components/ui/toast";
import { LeadFormDialog, type LeadFormOptions } from "@/components/leads/lead-form";

type T = { lp: Dictionary["lp"]; lv: Dictionary["lv"]; lf: Dictionary["lf"]; enums: Dictionary["enums"] };
type UserLite = { id: string; name: string; initials: string };
type QuoteLite = { id: string; number: string; status: string; total: number; issueDate: string };

const actIcon: Record<string, typeof Phone> = { call: Phone, whatsapp: MessageCircle, email: Mail, meeting: Video, note: StickyNote, stage: Check, system: Sparkles };
const composerTypes: ActivityType[] = ["note", "call", "whatsapp", "email", "meeting"];
const steps = leadStages.filter((s) => s !== "lost");

export function LeadProfile({
  lang, now, me, lead, activities, tasks, quotes, users, service, options, t,
}: {
  lang: string; now: number; me: string; lead: Lead; activities: Activity[]; tasks: Task[]; quotes: QuoteLite[];
  users: UserLite[]; service: string | null; options: LeadFormOptions; t: T;
}) {
  const { lp, enums } = t;
  const router = useRouter();
  const toast = useToast();
  const [pending, start] = useTransition();
  const [editOpen, setEditOpen] = useState(false);
  const [convertOpen, setConvertOpen] = useState(false);
  const [withProject, setWithProject] = useState(true);
  const [lostOpen, setLostOpen] = useState(false);
  const [lostReason, setLostReason] = useState(options.lostReasons[0] ?? "");
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [kind, setKind] = useState<ActivityType>("note");
  const [text, setText] = useState("");
  const [newTask, setNewTask] = useState("");
  const [optimisticStage, setOptimisticStage] = useOptimistic(lead.stage);

  const owner = users.find((u) => u.id === lead.ownerId);
  const userById = new Map(users.map((u) => [u.id, u]));
  const waNumber = lead.phone.replace(/\D/g, "");
  const stageAge = relative(lead.stageChangedAt, lang, now).replace(/^in /, "");

  const move = (stage: LeadStage) => {
    if (stage === lead.stage) return;
    if (stage === "lost") return setLostOpen(true);
    if (stage === "won") return setConvertOpen(true);
    start(async () => {
      setOptimisticStage(stage);
      await moveLead(lead.id, stage);
      toast(fill(lp.moved, { stage: label(enums, "stage", stage) }));
    });
  };

  const log = () =>
    start(async () => {
      if (!text.trim() && kind === "note") return;
      await logActivity(lead.id, kind, text);
      setText("");
      toast(lp.logged);
    });

  const follow = (days: number | null) =>
    start(async () => {
      if (days === null) {
        await setFollowUp(lead.id, null);
        toast(lp.followUpCleared, "info");
        return;
      }
      const d = new Date(now + days * 86_400_000);
      d.setHours(10, 0, 0, 0);
      await setFollowUp(lead.id, d.toISOString());
      toast(fill(lp.followUpSet, { when: `${date(d.toISOString(), lang, { weekday: "long", day: "numeric", month: "short" })}` }));
    });

  const aiTip =
    lead.stage === "new" ? lp.aiNew
      : lead.stage === "quote" ? fill(lp.aiQuote, { time: stageAge })
      : lead.stage === "won" ? lp.aiWon
      : lp.aiGeneric;

  const currentIndex = steps.indexOf(optimisticStage as (typeof steps)[number]);

  return (
    <main className="p-6 flex flex-col gap-6">
      {/* Header: name, stage stepper and actions */}
      <section className="bg-surface border border-border-subtle rounded-md p-5 flex flex-col gap-5">
        <div className="flex items-start justify-between gap-4 flex-wrap">
          <div className="flex items-center gap-4 min-w-0">
            <span className="w-12 h-12 rounded-md bg-electric-blue-container text-electric-blue-text flex items-center justify-center shrink-0">
              <Building2 className="w-6 h-6" strokeWidth={2} aria-hidden="true" />
            </span>
            <div className="min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <h2 className="font-headline text-headline-lg text-midnight-navy truncate">{lead.company}</h2>
                <Badge tone={stageTone[optimisticStage]}>{label(enums, "stage", optimisticStage)}</Badge>
              </div>
              <p className="text-body-sm text-slate-gray">
                {lead.contactName}
                {lead.industry && ` · ${lead.industry}`}
                {lead.city && ` · ${lead.city}`}
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2 flex-wrap">
            {lead.phone && (
              <>
                <a href={`tel:${waNumber}`} onClick={() => start(async () => { await logActivity(lead.id, "call", ""); })} className="inline-flex items-center gap-1.5 px-3 py-2 rounded border border-border-subtle hover:bg-surface-subtle font-label text-label-lg">
                  <Phone className="w-4 h-4 text-electric-blue" strokeWidth={2} aria-hidden="true" />{lp.call}
                </a>
                <a href={`https://wa.me/${waNumber}`} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1.5 px-3 py-2 rounded border border-border-subtle hover:bg-surface-subtle font-label text-label-lg">
                  <MessageCircle className="w-4 h-4 text-success" strokeWidth={2} aria-hidden="true" />{lp.whatsapp}
                </a>
              </>
            )}
            {lead.email && (
              <a href={`mailto:${lead.email}`} className="inline-flex items-center gap-1.5 px-3 py-2 rounded border border-border-subtle hover:bg-surface-subtle font-label text-label-lg">
                <Mail className="w-4 h-4 text-slate-gray" strokeWidth={2} aria-hidden="true" />{lp.email}
              </a>
            )}
            <Button variant="secondary" onClick={() => setEditOpen(true)}>
              <Pencil className="w-4 h-4 text-slate-gray" strokeWidth={2} aria-hidden="true" />{lp.edit}
            </Button>
            {lead.clientId ? (
              <Link href={`/${lang}/admin/clients/${lead.clientId}`} className="inline-flex items-center gap-1.5 px-4 py-2 rounded bg-success text-on-dark font-label text-label-lg hover:opacity-90">
                <Building2 className="w-4 h-4" strokeWidth={2} aria-hidden="true" />{lp.openClient}
              </Link>
            ) : (
              <Button onClick={() => setConvertOpen(true)}>
                <Check className="w-4 h-4" strokeWidth={2} aria-hidden="true" />{lp.convert}
              </Button>
            )}
            <Button variant="danger-ghost" onClick={() => setConfirmDelete(true)} aria-label={lp.delete} title={lp.delete}>
              <Trash2 className="w-4 h-4" strokeWidth={2} aria-hidden="true" />
            </Button>
          </div>
        </div>

        {/* Stage stepper: click a step to move the deal */}
        <ol className="grid grid-cols-6 gap-1.5">
          {steps.map((s, i) => {
            const done = optimisticStage !== "lost" && i <= currentIndex;
            const isCurrent = s === optimisticStage;
            return (
              <li key={s}>
                <button
                  type="button" onClick={() => move(s)} disabled={pending} title={fill(lp.moveTo, { stage: label(enums, "stage", s) })}
                  className={`w-full flex flex-col gap-1.5 text-start group`}
                >
                  <span className={`h-1.5 rounded-full transition-colors ${done ? (s === "won" ? "bg-success" : "bg-electric-blue") : "bg-surface-subtle group-hover:bg-border-strong"}`} />
                  <span className={`font-label text-label-sm ${isCurrent ? "text-midnight-navy font-semibold" : "text-slate-gray group-hover:text-midnight-navy"}`}>{label(enums, "stage", s)}</span>
                </button>
              </li>
            );
          })}
        </ol>
        {optimisticStage === "lost" && (
          <p className="text-body-sm text-danger-text">{label(enums, "stage", "lost")}{lead.lostReason && `: ${lead.lostReason}`}</p>
        )}
        {optimisticStage !== "lost" && optimisticStage !== "won" && (
          <button type="button" onClick={() => setLostOpen(true)} className="self-start text-label-sm text-slate-gray hover:text-danger-text">{lp.lostTitle}</button>
        )}
      </section>

      <div className="grid grid-cols-12 gap-6 items-start">
        {/* Details */}
        <div className="col-span-12 lg:col-span-4 xl:col-span-3 flex flex-col gap-6">
          <Card title={lp.details}>
            <dl className="flex flex-col gap-3 text-body-sm">
              <Row icon={Users} label={lp.contact} value={lead.contactName || "—"} />
              <Row icon={Phone} label={t.lf.phone} value={lead.phone ? <span dir="ltr" className="font-mono">{lead.phone}</span> : "—"} />
              <Row icon={Mail} label={t.lf.email} value={lead.email ? <a href={`mailto:${lead.email}`} className="text-electric-blue-text hover:underline break-all">{lead.email}</a> : "—"} />
              <Row icon={Globe} label={t.lf.website} value={lead.website ? <a href={`https://${lead.website}`} target="_blank" rel="noreferrer" className="text-electric-blue-text hover:underline break-all" dir="ltr">{lead.website}</a> : "—"} />
              <Row icon={MapPin} label={t.lf.city} value={lead.city || "—"} />
              <Row icon={Sparkles} label={t.lf.source} value={label(enums, "source", lead.source)} />
              <Row icon={Users} label={t.lf.owner} value={owner ? <span className="inline-flex items-center gap-2"><Avatar initials={owner.initials} className="w-6 h-6" />{owner.name}</span> : "—"} />
              <Row icon={CalendarClock} label={lp.added} value={dateLong(lead.createdAt, lang)} />
            </dl>
            {lead.tags.length > 0 && (
              <div className="mt-4 pt-4 border-t border-border-subtle flex flex-wrap gap-1.5">
                <Tag className="w-4 h-4 text-slate-gray" strokeWidth={2} aria-label={lp.tags} />
                {lead.tags.map((x) => <Badge key={x}>{x}</Badge>)}
              </div>
            )}
            {lead.notes && (
              <div className="mt-4 pt-4 border-t border-border-subtle">
                <p className="font-label text-label-sm text-slate-gray mb-1">{lp.notes}</p>
                <p className="text-body-sm text-midnight-navy whitespace-pre-line">{lead.notes}</p>
              </div>
            )}
          </Card>
        </div>

        {/* Timeline */}
        <div className="col-span-12 lg:col-span-8 xl:col-span-6 flex flex-col gap-6">
          <Card title={lp.timeline}>
            <div className="rounded border border-border-subtle focus-within:ring-2 focus-within:ring-electric-blue mb-5">
              <div className="flex items-center gap-1 px-2 pt-2" role="tablist">
                {composerTypes.map((c) => {
                  const Icon = actIcon[c];
                  return (
                    <button
                      key={c} type="button" role="tab" aria-selected={kind === c} onClick={() => setKind(c)}
                      className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded font-label text-label-sm ${kind === c ? "bg-electric-blue-container text-electric-blue-text" : "text-slate-gray hover:bg-surface-subtle"}`}
                    >
                      <Icon className="w-3.5 h-3.5" strokeWidth={2} aria-hidden="true" />{label(enums, "act", c)}
                    </button>
                  );
                })}
              </div>
              <Textarea
                value={text} onChange={(e) => setText(e.target.value)} rows={3} placeholder={lp.composerPlaceholder}
                onKeyDown={(e) => { if (e.key === "Enter" && (e.ctrlKey || e.metaKey)) log(); }}
                className="border-0 focus:ring-0 resize-none"
              />
              <div className="flex justify-end px-2 pb-2">
                <Button size="sm" onClick={log} loading={pending} disabled={kind === "note" && !text.trim()}>{lp.log}</Button>
              </div>
            </div>

            {activities.length === 0 ? (
              <p className="text-body-sm text-slate-gray text-center py-6">{lp.noActivity}</p>
            ) : (
              <ol className="relative flex flex-col gap-5 before:absolute before:top-2 before:bottom-2 before:start-[15px] before:w-px before:bg-border-subtle">
                {activities.map((a) => {
                  const Icon = actIcon[a.type] ?? StickyNote;
                  const who = userById.get(a.userId);
                  const system = !!a.meta?.event;
                  return (
                    <li key={a.id} className="relative flex gap-3 group">
                      <span className={`relative z-10 w-8 h-8 rounded-full flex items-center justify-center shrink-0 border-2 border-surface ${system ? "bg-surface-subtle text-slate-gray" : "bg-electric-blue-container text-electric-blue-text"}`}>
                        <Icon className="w-3.5 h-3.5" strokeWidth={2} aria-hidden="true" />
                      </span>
                      <div className="flex-1 min-w-0 pt-1">
                        <p className="text-body-sm text-midnight-navy">
                          {!system && <span className="font-medium">{label(enums, "act", a.type)}{a.text && ": "}</span>}
                          <span className="whitespace-pre-line">{activityText(a, enums, lang)}</span>
                        </p>
                        <p className="text-label-sm text-slate-gray">{who?.name} · {dateLong(a.at, lang)} {time(a.at, lang)}</p>
                      </div>
                      {!system && (
                        <button
                          type="button" aria-label={lp.removeEntry} title={lp.removeEntry}
                          onClick={() => start(async () => { await deleteActivity(a.id); })}
                          className="opacity-0 group-hover:opacity-100 focus:opacity-100 w-7 h-7 rounded flex items-center justify-center text-slate-gray hover:bg-surface-subtle"
                        >
                          <X className="w-3.5 h-3.5" strokeWidth={2} aria-hidden="true" />
                        </button>
                      )}
                    </li>
                  );
                })}
              </ol>
            )}
          </Card>
        </div>

        {/* Deal, follow-up, tasks, quotes, tip */}
        <div className="col-span-12 xl:col-span-3 grid grid-cols-1 md:grid-cols-2 xl:grid-cols-1 gap-6">
          <Card title={lp.deal}>
            <p className="font-metric text-metric-lg text-midnight-navy tabular-nums">{lead.value ? money(lead.value, lang) : "—"}</p>
            <p className="text-body-sm text-slate-gray mt-1">{lp.interestedIn}: <span className="text-midnight-navy">{service ?? t.lf.noService}</span></p>
            <p className="text-label-sm text-slate-gray mt-2">{fill(lp.inStageFor, { time: stageAge })}</p>
          </Card>

          <Card title={lp.followUp}>
            {lead.nextFollowUpAt ? (
              <div className="flex items-center justify-between gap-2">
                <div>
                  <p className={`font-label text-label-lg ${new Date(lead.nextFollowUpAt).getTime() < now ? "text-danger-text" : "text-midnight-navy"}`}>
                    {date(lead.nextFollowUpAt, lang, { weekday: "long", day: "numeric", month: "short" })} · {time(lead.nextFollowUpAt, lang)}
                  </p>
                  <p className="text-label-sm text-slate-gray">{relative(lead.nextFollowUpAt, lang, now)}</p>
                </div>
                <Button variant="ghost" size="sm" onClick={() => follow(null)}>{lp.clear}</Button>
              </div>
            ) : (
              <p className="text-body-sm text-slate-gray">{lp.noFollowUp}</p>
            )}
            <div className="flex flex-wrap items-center gap-1.5 mt-3">
              <span className="text-label-sm text-slate-gray">{lp.quick}</span>
              {[[1, lp.in1d], [3, lp.in3d], [7, lp.in1w]].map(([d, l]) => (
                <button key={String(d)} type="button" onClick={() => follow(Number(d))} className="px-2.5 py-1 rounded-full border border-border-subtle text-label-sm hover:border-electric-blue hover:text-electric-blue-text">{l}</button>
              ))}
            </div>
          </Card>

          <Card title={lp.tasks}>
            <ul className="flex flex-col gap-1 -mx-2 mb-2">
              {tasks.filter((x) => x.status !== "done").length === 0 && <li className="px-2 text-body-sm text-slate-gray">{lp.noTasks}</li>}
              {tasks.filter((x) => x.status !== "done").map((x) => (
                <li key={x.id}>
                  <label className="flex items-start gap-2.5 px-2 py-1.5 rounded hover:bg-surface-subtle cursor-pointer">
                    <input type="checkbox" className="mt-0.5 rounded border-border-strong text-primary" onChange={() => start(async () => { await setTaskStatus(x.id, "done"); })} />
                    <span className="text-body-sm">{x.title}{x.dueDate && <span className="block text-label-sm text-slate-gray">{date(x.dueDate, lang)}</span>}</span>
                  </label>
                </li>
              ))}
            </ul>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (!newTask.trim()) return;
                start(async () => {
                  await createTask({ title: newTask, status: "todo", priority: "medium", assigneeId: me, dueDate: null, projectId: null, leadId: lead.id });
                  setNewTask("");
                });
              }}
              className="flex items-center gap-2"
            >
              <Plus className="w-4 h-4 text-slate-gray shrink-0" strokeWidth={2} aria-hidden="true" />
              <input value={newTask} onChange={(e) => setNewTask(e.target.value)} placeholder={lp.addTask} className="flex-1 bg-transparent text-body-sm py-1 border-b border-transparent focus:border-electric-blue focus:outline-none" />
            </form>
          </Card>

          <Card title={lp.quotes} action={<Link href={`/${lang}/admin/quotes?new=1&lead=${lead.id}`} className="font-label text-label-sm text-electric-blue-text hover:underline">{lp.newQuote}</Link>}>
            {quotes.length === 0 ? (
              <p className="text-body-sm text-slate-gray">{lp.noQuotes}</p>
            ) : (
              <ul className="flex flex-col gap-2">
                {quotes.map((q) => (
                  <li key={q.id}>
                    <Link href={`/${lang}/admin/quotes/${q.id}`} className="flex items-center justify-between gap-2 hover:bg-surface-subtle -mx-2 px-2 py-1.5 rounded">
                      <span className="flex items-center gap-2">
                        <FileText className="w-4 h-4 text-slate-gray" strokeWidth={2} aria-hidden="true" />
                        <span className="font-mono text-mono-sm">{q.number}</span>
                      </span>
                      <span className="flex items-center gap-2">
                        <span className="font-mono text-label-sm tabular-nums">{money(q.total, lang)}</span>
                        <Badge tone={quoteTone[q.status]}>{label(enums, "q", q.status)}</Badge>
                      </span>
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </Card>

          <article className="bg-royal-violet-container border border-royal-violet/30 rounded-md p-4">
            <p className="flex items-center gap-2 text-royal-violet font-label text-label-lg font-semibold mb-1.5">
              <Sparkles className="w-4 h-4" strokeWidth={2} aria-hidden="true" />{lp.aiTitle}
            </p>
            <p className="text-body-sm text-midnight-navy">{aiTip}</p>
          </article>
        </div>
      </div>

      <LeadFormDialog open={editOpen} onClose={() => setEditOpen(false)} lead={lead} options={options} t={t} defaultOwnerId={me} />

      <Dialog
        open={convertOpen} onClose={() => setConvertOpen(false)} size="sm" closeLabel={lp.cancel}
        title={fill(lp.convertTitle, { name: lead.company })}
        footer={<>
          <Button variant="secondary" onClick={() => setConvertOpen(false)}>{lp.cancel}</Button>
          <Button
            loading={pending}
            onClick={() => start(async () => {
              const res = await convertLead(lead.id, { createProject: withProject && !!service });
              setConvertOpen(false);
              toast(fill(lp.converted, { name: lead.company }));
              if (res.ok && res.data?.projectId) router.push(`/${lang}/admin/projects/${res.data.projectId}`);
            })}
          >
            {lp.convert}
          </Button>
        </>}
      >
        <p className="text-body-sm text-slate-gray">{lp.convertText}</p>
        {service && (
          <label className="mt-4 flex items-center gap-2 text-body-sm cursor-pointer">
            <input type="checkbox" checked={withProject} onChange={(e) => setWithProject(e.target.checked)} className="rounded border-border-strong text-primary" />
            {fill(lp.createProject, { service })}
          </label>
        )}
      </Dialog>

      <Dialog
        open={lostOpen} onClose={() => setLostOpen(false)} size="sm" title={lp.lostTitle} closeLabel={lp.cancel}
        footer={<>
          <Button variant="secondary" onClick={() => setLostOpen(false)}>{lp.cancel}</Button>
          <Button variant="danger" loading={pending} onClick={() => start(async () => {
            setOptimisticStage("lost");
            await moveLead(lead.id, "lost", lostReason);
            setLostOpen(false);
            toast(fill(lp.moved, { stage: label(enums, "stage", "lost") }), "info");
          })}>{lp.markLost}</Button>
        </>}
      >
        <label className="flex flex-col gap-1.5">
          <span className="font-label text-label-lg">{lp.lostReason}</span>
          <Select value={lostReason} onChange={(e) => setLostReason(e.target.value)}>
            {options.lostReasons.map((r) => <option key={r}>{r}</option>)}
          </Select>
        </label>
      </Dialog>

      <Dialog
        open={confirmDelete} onClose={() => setConfirmDelete(false)} size="sm" title={lp.delete} closeLabel={lp.cancel}
        footer={<>
          <Button variant="secondary" onClick={() => setConfirmDelete(false)}>{lp.cancel}</Button>
          <Button variant="danger" loading={pending} onClick={() => start(async () => {
            const res = await deleteLeads([lead.id]);
            const gone = res.ok ? res.data?.deleted ?? [] : [];
            toast(lp.deleted, "success", { label: t.lv.undo, run: () => start(async () => { await restoreLeads(gone); router.push(`/${lang}/admin/leads/${lead.id}`); }) });
            router.push(`/${lang}/admin/leads`);
          })}>{t.lv.delete}</Button>
        </>}
      >
        <p className="text-body-sm text-slate-gray">{fill(lp.deleteConfirm, { name: lead.company })}</p>
      </Dialog>
    </main>
  );
}

function Row({ icon: Icon, label: l, value }: { icon: typeof Phone; label: string; value: React.ReactNode }) {
  return (
    <div className="flex items-start gap-3">
      <Icon className="w-4 h-4 text-slate-gray mt-0.5 shrink-0" strokeWidth={2} aria-hidden="true" />
      <div className="min-w-0">
        <dt className="text-label-sm text-slate-gray">{l}</dt>
        <dd className="text-midnight-navy">{value}</dd>
      </div>
    </div>
  );
}
