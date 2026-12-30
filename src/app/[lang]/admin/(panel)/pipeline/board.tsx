"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useMemo, useOptimistic, useState, useTransition, type DragEvent } from "react";
import { Columns3, MessageCircle, Plus, Search, Table2 } from "lucide-react";
import type { Dictionary } from "@/i18n/dictionaries";
import { fill } from "@/i18n/config";
import { convertLead, moveLead } from "@/lib/actions/leads";
import { leadStages, type Lead, type LeadStage } from "@/lib/db/types";
import { money } from "@/lib/format";
import { label } from "@/lib/labels";
import { Avatar, Badge, Button, Select } from "@/components/ui/kit";
import { Dialog } from "@/components/ui/dialog";
import { MultiFilter } from "@/components/ui/filters";
import { useToast } from "@/components/ui/toast";
import { LeadFormDialog, type LeadFormOptions } from "@/components/leads/lead-form";

type T = { pl: Dictionary["pl"]; lp: Dictionary["lp"]; lv: Dictionary["lv"]; lf: Dictionary["lf"]; enums: Dictionary["enums"] };
type UserLite = { id: string; name: string; initials: string };

/** Chance of closing by stage, for the "expected to close" number */
const probability: Record<LeadStage, number> = { new: 0.1, contacted: 0.2, audit: 0.35, quote: 0.5, negotiation: 0.7, won: 1, lost: 0 };
const accent: Record<LeadStage, string> = {
  new: "bg-slate-gray", contacted: "bg-sky-cyan", audit: "bg-electric-blue", quote: "bg-midnight-navy", negotiation: "bg-warning", won: "bg-success", lost: "bg-danger",
};

export function Board({
  lang, now, me, leads, users, services, options, t,
}: { lang: string; now: number; me: string; leads: Lead[]; users: UserLite[]; services: { id: string; name: string }[]; options: LeadFormOptions; t: T }) {
  const { pl, enums } = t;
  const router = useRouter();
  const toast = useToast();
  const [pending, start] = useTransition();
  const [q, setQ] = useState("");
  const [owners, setOwners] = useState<string[]>([]);
  const [svc, setSvc] = useState<string[]>([]);
  const [showLost, setShowLost] = useState(false);
  const [over, setOver] = useState<LeadStage | null>(null);
  const [dragId, setDragId] = useState<string | null>(null);
  const [addStage, setAddStage] = useState<LeadStage | null>(null);
  const [won, setWon] = useState<Lead | null>(null);
  const [lost, setLost] = useState<Lead | null>(null);
  const [reason, setReason] = useState(options.lostReasons[0] ?? "");

  const [board, moveLocal] = useOptimistic(leads, (all, m: { id: string; stage: LeadStage }) => all.map((l) => (l.id === m.id ? { ...l, stage: m.stage, stageChangedAt: new Date().toISOString() } : l)));
  const userById = new Map(users.map((u) => [u.id, u]));
  const serviceById = new Map(services.map((s) => [s.id, s.name]));

  const visible = useMemo(() => {
    const needle = q.trim().toLowerCase();
    return board.filter((l) =>
      (!needle || `${l.company} ${l.contactName}`.toLowerCase().includes(needle)) &&
      (!owners.length || owners.includes(l.ownerId)) &&
      (!svc.length || svc.includes(l.serviceId ?? "none")),
    );
  }, [board, q, owners, svc]);

  const columns = leadStages.filter((s) => showLost || s !== "lost");
  const open = visible.filter((l) => l.stage !== "won" && l.stage !== "lost");
  const total = open.reduce((s, l) => s + l.value, 0);
  const expected = open.reduce((s, l) => s + l.value * probability[l.stage], 0);

  const doMove = (lead: Lead, stage: LeadStage, extra?: () => Promise<unknown>) =>
    start(async () => {
      moveLocal({ id: lead.id, stage });
      if (extra) await extra();
      else await moveLead(lead.id, stage);
      toast(fill(pl.moved, { name: lead.company, stage: label(enums, "stage", stage) }));
    });

  const drop = (e: DragEvent, stage: LeadStage) => {
    e.preventDefault();
    setOver(null);
    const lead = board.find((l) => l.id === (e.dataTransfer.getData("text/plain") || dragId));
    setDragId(null);
    if (!lead || lead.stage === stage) return;
    if (stage === "won") return setWon(lead);
    if (stage === "lost") return setLost(lead);
    doMove(lead, stage);
  };

  return (
    <main className="p-6 flex flex-col gap-4 min-w-0">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <div className="relative w-64">
            <Search className="w-4 h-4 text-slate-gray absolute start-3 top-1/2 -translate-y-1/2" strokeWidth={2} aria-hidden="true" />
            <input type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder={pl.search} className="w-full ps-9 pe-3 py-1.5 rounded-full border border-border-subtle bg-surface text-body-sm focus:outline-none focus:ring-2 focus:ring-electric-blue" />
          </div>
          <MultiFilter label={pl.owner} value={owners} onChange={setOwners} options={users.map((u) => ({ value: u.id, label: u.name }))} />
          <MultiFilter label={pl.service} value={svc} onChange={setSvc} options={[...services.map((s) => ({ value: s.id, label: s.name })), { value: "none", label: pl.noService }]} />
          <button type="button" onClick={() => setShowLost((v) => !v)} className="px-3 py-1.5 rounded-full border border-border-subtle text-label-sm hover:border-electric-blue">{showLost ? pl.hideLost : pl.showLost}</button>
        </div>
        <div className="flex items-center gap-6">
          <div className="text-end">
            <p className="text-label-sm text-slate-gray">{pl.total}</p>
            <p className="font-metric text-metric-md text-midnight-navy tabular-nums">{money(total, lang)}</p>
          </div>
          <div className="text-end">
            <p className="text-label-sm text-slate-gray">{pl.weighted}</p>
            <p className="font-metric text-metric-md text-electric-blue-text tabular-nums">{money(Math.round(expected / 500) * 500, lang)}</p>
          </div>
          <div className="inline-flex p-1 rounded bg-surface border border-border-subtle">
            <Link className="inline-flex items-center gap-1 px-2.5 py-1 rounded-sm text-slate-gray hover:text-midnight-navy font-label text-label-sm" href={`/${lang}/admin/leads`}>
              <Table2 className="w-3.5 h-3.5" strokeWidth={2} aria-hidden="true" />{pl.table}
            </Link>
            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-sm bg-electric-blue-container text-electric-blue-text font-label text-label-sm">
              <Columns3 className="w-3.5 h-3.5" strokeWidth={2} aria-hidden="true" />{pl.kanban}
            </span>
          </div>
        </div>
      </div>
      <p className="text-label-sm text-slate-gray -mt-1">{pl.dragHint}</p>

      <div className={`flex gap-4 overflow-x-auto pb-4 -mx-6 px-6 items-start ${pending ? "cursor-progress" : ""}`}>
        {columns.map((stage) => {
          const cards = visible.filter((l) => l.stage === stage).sort((a, b) => b.value - a.value);
          const sum = cards.reduce((s, l) => s + l.value, 0);
          return (
            <section
              key={stage}
              onDragOver={(e) => { e.preventDefault(); setOver(stage); }}
              onDragLeave={() => setOver((o) => (o === stage ? null : o))}
              onDrop={(e) => drop(e, stage)}
              aria-label={label(enums, "stage", stage)}
              className={`w-[272px] shrink-0 rounded-md border flex flex-col max-h-[calc(100vh-230px)] transition-colors ${over === stage ? "bg-electric-blue-container border-electric-blue" : "bg-surface-subtle border-border-subtle"}`}
            >
              <header className="px-3 pt-3 pb-2">
                <div className="flex items-center justify-between gap-2">
                  <span className="flex items-center gap-2 font-label text-label-lg text-midnight-navy">
                    <span className={`w-2 h-2 rounded-full ${accent[stage]}`} />
                    {label(enums, "stage", stage)}
                    <span className="font-mono text-label-sm text-slate-gray tabular-nums">{cards.length}</span>
                  </span>
                  <button type="button" onClick={() => setAddStage(stage)} aria-label={fill(pl.addHere, { stage: label(enums, "stage", stage) })} title={fill(pl.addHere, { stage: label(enums, "stage", stage) })} className="w-7 h-7 rounded flex items-center justify-center text-slate-gray hover:bg-surface">
                    <Plus className="w-4 h-4" strokeWidth={2} aria-hidden="true" />
                  </button>
                </div>
                <p className="font-mono text-label-sm text-slate-gray tabular-nums mt-0.5">{money(sum, lang)}</p>
              </header>
              <div className="flex-1 overflow-y-auto px-2 pb-2 flex flex-col gap-2 min-h-24">
                {cards.length === 0 && <p className="text-center text-label-sm text-slate-gray py-6 border border-dashed border-border-strong rounded">{pl.empty}</p>}
                {cards.map((l) => {
                  const owner = userById.get(l.ownerId);
                  const days = Math.max(0, Math.floor((now - new Date(l.stageChangedAt).getTime()) / 86_400_000));
                  const stale = days > 7 && stage !== "won" && stage !== "lost";
                  return (
                    <article
                      key={l.id}
                      draggable
                      onDragStart={(e) => { e.dataTransfer.setData("text/plain", l.id); e.dataTransfer.effectAllowed = "move"; setDragId(l.id); }}
                      onDragEnd={() => { setDragId(null); setOver(null); }}
                      className={`bg-surface border rounded p-3 cursor-grab active:cursor-grabbing hover:border-border-strong hover:shadow-sm transition ${dragId === l.id ? "opacity-50" : ""} ${l.tags.includes("Hot") ? "border-electric-blue/50" : "border-border-subtle"}`}
                    >
                      <button type="button" onClick={() => router.push(`/${lang}/admin/leads/${l.id}`)} className="block w-full text-start">
                        <p className="font-label text-label-lg text-midnight-navy truncate">{l.company}</p>
                        <p className="text-label-sm text-slate-gray truncate">{l.contactName}</p>
                        {l.serviceId && <Badge tone="blue" className="mt-2 max-w-full"><span className="truncate">{serviceById.get(l.serviceId)}</span></Badge>}
                      </button>
                      <div className="flex items-center justify-between mt-2.5">
                        <span className="font-mono text-label-lg text-midnight-navy tabular-nums">{l.value ? money(l.value, lang) : "—"}</span>
                        <span className="flex items-center gap-1.5">
                          {l.phone && (
                            <a href={`https://wa.me/${l.phone.replace(/\D/g, "")}`} target="_blank" rel="noreferrer" aria-label="WhatsApp" className="text-success hover:opacity-80" onClick={(e) => e.stopPropagation()}>
                              <MessageCircle className="w-4 h-4" strokeWidth={2} aria-hidden="true" />
                            </a>
                          )}
                          <span className={`font-mono text-label-sm tabular-nums ${stale ? "text-danger-text" : "text-slate-gray"}`}>{fill(pl.days, { count: days })}</span>
                          {owner && <Avatar initials={owner.initials} className="w-6 h-6" />}
                        </span>
                      </div>
                    </article>
                  );
                })}
              </div>
            </section>
          );
        })}
      </div>

      <LeadFormDialog open={!!addStage} onClose={() => setAddStage(null)} options={options} t={t} defaultOwnerId={me} defaultStage={addStage ?? undefined} />

      <Dialog
        open={!!won} onClose={() => setWon(null)} size="sm" closeLabel={t.lp.cancel}
        title={fill(t.lp.convertTitle, { name: won?.company ?? "" })}
        footer={<>
          <Button variant="secondary" onClick={() => setWon(null)}>{t.lp.cancel}</Button>
          <Button onClick={() => { const l = won!; setWon(null); doMove(l, "won", () => convertLead(l.id, { createProject: !!l.serviceId })); }}>{t.lp.convert}</Button>
        </>}
      >
        <p className="text-body-sm text-slate-gray">{t.lp.convertText}</p>
      </Dialog>

      <Dialog
        open={!!lost} onClose={() => setLost(null)} size="sm" title={t.lp.lostTitle} closeLabel={t.lp.cancel}
        footer={<>
          <Button variant="secondary" onClick={() => setLost(null)}>{t.lp.cancel}</Button>
          <Button variant="danger" onClick={() => { const l = lost!; setLost(null); doMove(l, "lost", () => moveLead(l.id, "lost", reason)); }}>{t.lp.markLost}</Button>
        </>}
      >
        <label className="flex flex-col gap-1.5">
          <span className="font-label text-label-lg">{t.lp.lostReason}</span>
          <Select value={reason} onChange={(e) => setReason(e.target.value)}>
            {options.lostReasons.map((r) => <option key={r}>{r}</option>)}
          </Select>
        </label>
      </Dialog>
    </main>
  );
}
