"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useMemo, useState, useTransition } from "react";
import {
  ArrowDown, ArrowUp, ChevronLeft, ChevronRight, Columns3, Download, FileSpreadsheet, MoreHorizontal,
  Pencil, Plus, Search, Table2, Trash2, Users, X,
} from "lucide-react";
import type { Dictionary } from "@/i18n/dictionaries";
import { fill } from "@/i18n/config";
import { bulkUpdateLeads, deleteLeads, restoreLeads } from "@/lib/actions/leads";
import { leadSources, leadStages, type Lead, type LeadStage } from "@/lib/db/types";
import { money, relative } from "@/lib/format";
import { label } from "@/lib/labels";
import { stageTone } from "@/lib/tones";
import { Avatar, Badge, Button, Empty } from "@/components/ui/kit";
import { Dialog } from "@/components/ui/dialog";
import { MultiFilter, Tabs, downloadCsv } from "@/components/ui/filters";
import { Popover } from "@/components/ui/popover";
import { useToast } from "@/components/ui/toast";
import { LeadFormDialog, type LeadFormOptions } from "@/components/leads/lead-form";

type T = { lv: Dictionary["lv"]; lf: Dictionary["lf"]; enums: Dictionary["enums"] };
type UserLite = { id: string; name: string; initials: string };
type Tab = "all" | "mine" | "week" | "due" | "maps";
type SortKey = "company" | "stage" | "value" | "lastContactAt" | "nextFollowUpAt" | "createdAt";

const pageSize = 15;

export function LeadsView({
  lang, now, me, leads, users, options, t,
}: { lang: string; now: number; me: string; leads: Lead[]; users: UserLite[]; options: LeadFormOptions; t: T }) {
  const { lv, enums } = t;
  const router = useRouter();
  const params = useSearchParams();
  const toast = useToast();
  const [pending, start] = useTransition();

  const [tab, setTab] = useState<Tab>(params.get("followUp") === "due" ? "due" : "all");
  const [q, setQ] = useState("");
  const [stages, setStages] = useState<string[]>(params.get("stage") ? [params.get("stage")!] : []);
  const [sources, setSources] = useState<string[]>([]);
  const [owners, setOwners] = useState<string[]>([]);
  const [industries, setIndustries] = useState<string[]>([]);
  const [cities, setCities] = useState<string[]>([]);
  const [tags, setTags] = useState<string[]>([]);
  const [sort, setSort] = useState<{ key: SortKey; dir: 1 | -1 }>({ key: "createdAt", dir: -1 });
  const [page, setPage] = useState(0);
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [editing, setEditing] = useState<Lead | null>(null);
  const [formOpen, setFormOpen] = useState(params.get("new") === "1");
  const [confirm, setConfirm] = useState<string[] | null>(null);

  const userById = useMemo(() => new Map(users.map((u) => [u.id, u])), [users]);
  const dayEnd = new Date(now);
  dayEnd.setHours(23, 59, 59, 999);
  const isDue = (l: Lead) => !!l.nextFollowUpAt && new Date(l.nextFollowUpAt).getTime() <= dayEnd.getTime() && l.stage !== "won" && l.stage !== "lost";

  const tabFilter: Record<Tab, (l: Lead) => boolean> = {
    all: () => true,
    mine: (l) => l.ownerId === me,
    week: (l) => now - new Date(l.createdAt).getTime() < 7 * 86_400_000,
    due: isDue,
    maps: (l) => l.source === "google_maps",
  };

  const filtered = useMemo(() => {
    const needle = q.trim().toLowerCase();
    const needleDigits = needle.replace(/\D/g, "").replace(/^0/, "");
    const rows = leads.filter((l) => {
      if (!tabFilter[tab](l)) return false;
      if (stages.length && !stages.includes(l.stage)) return false;
      if (sources.length && !sources.includes(l.source)) return false;
      if (owners.length && !owners.includes(l.ownerId)) return false;
      if (industries.length && !industries.includes(l.industry)) return false;
      if (cities.length && !cities.includes(l.city)) return false;
      if (tags.length && !tags.some((x) => l.tags.includes(x))) return false;
      if (needle) {
        const hay = `${l.company} ${l.contactName} ${l.email} ${l.website}`.toLowerCase();
        const phoneHit = needleDigits.length >= 3 && l.phone.replace(/\D/g, "").includes(needleDigits);
        if (!hay.includes(needle) && !phoneHit) return false;
      }
      return true;
    });
    const stageIndex = (s: string) => leadStages.indexOf(s as LeadStage);
    return rows.sort((a, b) => {
      const k = sort.key;
      const av = k === "stage" ? stageIndex(a.stage) : (a[k] ?? "");
      const bv = k === "stage" ? stageIndex(b.stage) : (b[k] ?? "");
      if (av === bv) return 0;
      if (av === "") return 1;
      if (bv === "") return -1;
      return (av > bv ? 1 : -1) * sort.dir;
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [leads, tab, q, stages, sources, owners, industries, cities, tags, sort, now, me]);

  const pages = Math.max(1, Math.ceil(filtered.length / pageSize));
  const safePage = Math.min(page, pages - 1);
  const rows = filtered.slice(safePage * pageSize, safePage * pageSize + pageSize);
  const anyFilter = stages.length + sources.length + owners.length + industries.length + cities.length + tags.length > 0 || q !== "";
  const resetPage = <A,>(fn: (v: A) => void) => (v: A) => { fn(v); setPage(0); };

  const count = (pred: (l: Lead) => boolean) => leads.filter(pred).length;
  const countBy = (key: keyof Lead, value: string) => leads.filter((l) => l[key] === value).length;
  const distinct = (key: "industry" | "city") => Array.from(new Set(leads.map((l) => l[key]).filter(Boolean))).sort();

  const allOnPage = rows.length > 0 && rows.every((r) => selected.has(r.id));
  const toggle = (id: string) => setSelected((s) => { const n = new Set(s); if (n.has(id)) n.delete(id); else n.add(id); return n; });
  const ids = [...selected];

  const bulk = (change: Parameters<typeof bulkUpdateLeads>[1]) =>
    start(async () => {
      await bulkUpdateLeads(ids, change);
      toast(fill(lv.updatedN, { count: ids.length }));
      setSelected(new Set());
    });

  const remove = (list: string[]) =>
    start(async () => {
      const res = await deleteLeads(list);
      setSelected(new Set());
      setConfirm(null);
      const gone = res.ok ? res.data?.deleted ?? [] : [];
      toast(fill(lv.deletedN, { count: gone.length }), "success", {
        label: lv.undo,
        run: () => start(async () => { await restoreLeads(gone); toast(lv.restored, "info"); }),
      });
    });

  const exportCsv = () => {
    const list = selected.size ? filtered.filter((l) => selected.has(l.id)) : filtered;
    downloadCsv(`syncra-leads-${new Date(now).toISOString().slice(0, 10)}.csv`, [
      [t.lf.company, t.lf.contactName, t.lf.phone, t.lf.email, t.lf.website, t.lf.city, t.lf.industry, t.lf.source, t.lf.stage, t.lf.value, t.lf.owner, t.lf.tags, lv.colCreated],
      ...list.map((l) => [l.company, l.contactName, l.phone, l.email, l.website, l.city, l.industry, label(enums, "source", l.source), label(enums, "stage", l.stage), l.value, userById.get(l.ownerId)?.name ?? "", l.tags.join(" | "), l.createdAt.slice(0, 10)]),
    ]);
    toast(fill(lv.exported, { count: list.length }));
  };

  const th = (k: SortKey | null, children: string, className = "") => (
    <th key={children} className={`px-3 py-3 font-label text-label-sm text-slate-gray text-start ${className}`} aria-sort={k && sort.key === k ? (sort.dir === 1 ? "ascending" : "descending") : undefined}>
      {k ? (
        <button
          type="button" title={fill(lv.sortBy, { col: children })}
          onClick={() => setSort((s) => ({ key: k, dir: s.key === k ? (s.dir === 1 ? -1 : 1) : k === "company" ? 1 : -1 }))}
          className="inline-flex items-center gap-1 hover:text-midnight-navy"
        >
          {children}
          {sort.key === k && (sort.dir === 1 ? <ArrowUp className="w-3 h-3" strokeWidth={2.5} /> : <ArrowDown className="w-3 h-3" strokeWidth={2.5} />)}
        </button>
      ) : children}
    </th>
  );

  const followCell = (l: Lead) => {
    if (!l.nextFollowUpAt) return <span className="text-slate-gray">—</span>;
    const late = new Date(l.nextFollowUpAt).getTime() < now;
    return <span className={late ? "text-danger-text font-medium" : "text-midnight-navy"}>{relative(l.nextFollowUpAt, lang, now)}</span>;
  };

  return (
    <main className="p-6 flex flex-col gap-4">
      <div className="flex items-center justify-between gap-4 flex-wrap gap-y-3">
        <Tabs<Tab>
          value={tab}
          onChange={resetPage(setTab)}
          tabs={[
            { value: "all", label: lv.tabAll, count: leads.length },
            { value: "mine", label: lv.tabMine, count: count(tabFilter.mine) },
            { value: "week", label: lv.tabNewWeek, count: count(tabFilter.week) },
            { value: "due", label: lv.tabDue, count: count(isDue) },
            { value: "maps", label: lv.tabMaps, count: count(tabFilter.maps) },
          ]}
        />
        <div className="flex items-center gap-2">
          <div className="inline-flex p-1 rounded bg-surface border border-border-subtle">
            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-sm bg-electric-blue-container text-electric-blue-text font-label text-label-sm">
              <Table2 className="w-3.5 h-3.5" strokeWidth={2} aria-hidden="true" />{lv.table}
            </span>
            <Link className="inline-flex items-center gap-1 px-2.5 py-1 rounded-sm text-slate-gray hover:text-midnight-navy font-label text-label-sm" href={`/${lang}/admin/pipeline`}>
              <Columns3 className="w-3.5 h-3.5" strokeWidth={2} aria-hidden="true" />{lv.kanban}
            </Link>
          </div>
          <Button variant="secondary" onClick={exportCsv}>
            <Download className="w-4 h-4 text-slate-gray" strokeWidth={2} aria-hidden="true" />{lv.export}
          </Button>
          <Link className="inline-flex items-center gap-1.5 px-3 py-2 rounded border border-border-subtle bg-surface hover:bg-surface-subtle font-label text-label-lg text-midnight-navy" href={`/${lang}/admin/leads/import`}>
            <FileSpreadsheet className="w-4 h-4 text-success-text" strokeWidth={2} aria-hidden="true" />{lv.import}
          </Link>
          <Button onClick={() => { setEditing(null); setFormOpen(true); }}>
            <Plus className="w-4 h-4" strokeWidth={2} aria-hidden="true" />{lv.addLead}
          </Button>
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <div className="relative w-72 me-1">
          <Search className="w-4 h-4 text-slate-gray absolute start-3 top-1/2 -translate-y-1/2" strokeWidth={2} aria-hidden="true" />
          <input
            type="search" value={q} onChange={(e) => { setQ(e.target.value); setPage(0); }} placeholder={lv.searchPlaceholder}
            className="w-full ps-9 pe-3 py-1.5 rounded-full border border-border-subtle bg-surface text-body-sm focus:outline-none focus:ring-2 focus:ring-electric-blue"
          />
        </div>
        <MultiFilter label={lv.stage} value={stages} onChange={resetPage(setStages)} options={leadStages.map((s) => ({ value: s, label: label(enums, "stage", s), count: countBy("stage", s) }))} />
        <MultiFilter label={lv.source} value={sources} onChange={resetPage(setSources)} options={leadSources.map((s) => ({ value: s, label: label(enums, "source", s), count: countBy("source", s) })).filter((o) => o.count)} />
        <MultiFilter label={lv.owner} value={owners} onChange={resetPage(setOwners)} options={users.map((u) => ({ value: u.id, label: u.name, count: countBy("ownerId", u.id) }))} />
        <MultiFilter label={lv.industry} value={industries} onChange={resetPage(setIndustries)} options={distinct("industry").map((v) => ({ value: v, label: v, count: countBy("industry", v) }))} />
        <MultiFilter label={lv.city} value={cities} onChange={resetPage(setCities)} options={distinct("city").map((v) => ({ value: v, label: v, count: countBy("city", v) }))} />
        <MultiFilter label={lv.tags} value={tags} onChange={resetPage(setTags)} options={options.tags.map((v) => ({ value: v, label: v, count: leads.filter((l) => l.tags.includes(v)).length }))} />
        {anyFilter && (
          <button
            type="button"
            onClick={() => { setQ(""); setStages([]); setSources([]); setOwners([]); setIndustries([]); setCities([]); setTags([]); setPage(0); }}
            className="inline-flex items-center gap-1 px-2 py-1 text-label-sm text-slate-gray hover:text-midnight-navy"
          >
            <X className="w-3.5 h-3.5" strokeWidth={2} aria-hidden="true" />{lv.clearFilters}
          </button>
        )}
      </div>

      {selected.size > 0 && (
        <div className="sx-pop flex flex-wrap items-center gap-2 px-4 py-2.5 rounded-md bg-midnight-navy text-on-dark">
          <span className="font-label text-label-lg me-2">{fill(lv.nSelected, { count: selected.size })}</span>
          <BulkMenu label={lv.changeStage} items={leadStages.map((s) => ({ value: s, label: label(enums, "stage", s) }))} onPick={(v) => bulk({ stage: v as LeadStage })} />
          <BulkMenu label={lv.assignOwner} items={users.map((u) => ({ value: u.id, label: u.name }))} onPick={(v) => bulk({ ownerId: v })} />
          <BulkMenu label={lv.addTag} items={options.tags.map((x) => ({ value: x, label: x }))} onPick={(v) => bulk({ addTag: v })} />
          <button type="button" onClick={exportCsv} className="px-3 py-1.5 rounded hover:bg-midnight-navy-hover font-label text-label-sm">{lv.export}</button>
          <button type="button" onClick={() => setConfirm(ids)} className="px-3 py-1.5 rounded hover:bg-danger/20 text-[#ff9a9d] font-label text-label-sm inline-flex items-center gap-1">
            <Trash2 className="w-3.5 h-3.5" strokeWidth={2} aria-hidden="true" />{lv.delete}
          </button>
          <button type="button" onClick={() => setSelected(new Set())} aria-label={lv.cancel} className="ms-auto w-7 h-7 rounded hover:bg-midnight-navy-hover flex items-center justify-center">
            <X className="w-4 h-4" strokeWidth={2} aria-hidden="true" />
          </button>
        </div>
      )}

      <div className={`bg-surface border border-border-subtle rounded-md overflow-x-auto transition-opacity ${pending ? "opacity-70" : ""}`}>
        {rows.length === 0 ? (
          <Empty icon={<Users className="w-6 h-6" strokeWidth={2} />} title={lv.emptyTitle} text={lv.emptyText} />
        ) : (
          <table className="w-full border-collapse">
            <thead className="bg-surface-subtle border-b border-border-subtle">
              <tr>
                <th className="w-10 px-3 py-3">
                  <input
                    type="checkbox" aria-label={lv.selectAll} checked={allOnPage} className="rounded border-border-strong text-primary"
                    onChange={() => setSelected((s) => { const n = new Set(s); rows.forEach((r) => (allOnPage ? n.delete(r.id) : n.add(r.id))); return n; })}
                  />
                </th>
                {th("company", lv.colLead)}
                {th(null, lv.colPhone)}
                {th(null, lv.city)}
                {th(null, lv.source)}
                {th("stage", lv.stage)}
                {th("value", lv.colValue, "text-end")}
                {th(null, lv.owner)}
                {th("lastContactAt", lv.colLastContact)}
                {th("nextFollowUpAt", lv.colNextFollowUp)}
                <th className="w-10 px-3 py-3"><span className="sr-only">{lv.actions}</span></th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border-subtle text-body-sm">
              {rows.map((l) => {
                const owner = userById.get(l.ownerId);
                const on = selected.has(l.id);
                return (
                  <tr key={l.id} aria-selected={on} className={`${on ? "bg-electric-blue-container/60" : "hover:bg-surface-subtle"}`}>
                    <td className="px-3 py-2.5">
                      <input type="checkbox" checked={on} onChange={() => toggle(l.id)} aria-label={fill(lv.selectRow, { name: l.company })} className="rounded border-border-strong text-primary" />
                    </td>
                    <td className="px-3 py-2.5 max-w-64">
                      <Link className="font-medium text-midnight-navy hover:text-electric-blue-text block truncate" href={`/${lang}/admin/leads/${l.id}`}>{l.company}</Link>
                      <span className="text-label-sm text-slate-gray block truncate">{[l.contactName, l.industry].filter(Boolean).join(" · ")}</span>
                    </td>
                    <td className="px-3 py-2.5 font-mono text-mono-sm tabular-nums whitespace-nowrap" dir="ltr">{l.phone || "—"}</td>
                    <td className="px-3 py-2.5 whitespace-nowrap">{l.city}</td>
                    <td className="px-3 py-2.5 whitespace-nowrap text-slate-gray">{label(enums, "source", l.source)}</td>
                    <td className="px-3 py-2.5"><Badge tone={stageTone[l.stage]}>{label(enums, "stage", l.stage)}</Badge></td>
                    <td className="px-3 py-2.5 text-end font-mono tabular-nums whitespace-nowrap">{l.value ? money(l.value, lang) : "—"}</td>
                    <td className="px-3 py-2.5">{owner && <span title={owner.name}><Avatar initials={owner.initials} /></span>}</td>
                    <td className="px-3 py-2.5 whitespace-nowrap text-slate-gray">{l.lastContactAt ? relative(l.lastContactAt, lang, now) : lv.never}</td>
                    <td className="px-3 py-2.5 whitespace-nowrap">{followCell(l)}</td>
                    <td className="px-3 py-2.5">
                      <Popover
                        panelClassName="w-40 p-1.5"
                        trigger={() => (
                          <button type="button" aria-label={lv.actions} className="w-8 h-8 rounded flex items-center justify-center text-slate-gray hover:bg-surface-subtle">
                            <MoreHorizontal className="w-4 h-4" strokeWidth={2} aria-hidden="true" />
                          </button>
                        )}
                      >
                        {(close) => (
                          <div className="flex flex-col">
                            <button type="button" onClick={() => { close(); router.push(`/${lang}/admin/leads/${l.id}`); }} className="px-3 py-2 rounded hover:bg-surface-subtle text-start font-label text-label-lg">{lv.open}</button>
                            <button type="button" onClick={() => { close(); setEditing(l); setFormOpen(true); }} className="px-3 py-2 rounded hover:bg-surface-subtle text-start font-label text-label-lg inline-flex items-center gap-2">
                              <Pencil className="w-3.5 h-3.5 text-slate-gray" strokeWidth={2} aria-hidden="true" />{lv.edit}
                            </button>
                            <button type="button" onClick={() => { close(); setConfirm([l.id]); }} className="px-3 py-2 rounded hover:bg-danger-container text-danger-text text-start font-label text-label-lg inline-flex items-center gap-2">
                              <Trash2 className="w-3.5 h-3.5" strokeWidth={2} aria-hidden="true" />{lv.delete}
                            </button>
                          </div>
                        )}
                      </Popover>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        )}
      </div>

      {filtered.length > 0 && (
        <div className="flex items-center justify-between text-body-sm text-slate-gray">
          <span>{fill(lv.showing, { from: safePage * pageSize + 1, to: Math.min(filtered.length, (safePage + 1) * pageSize), total: filtered.length })}</span>
          <div className="flex items-center gap-2">
            <Button variant="secondary" size="sm" disabled={safePage === 0} onClick={() => setPage(safePage - 1)}>
              <ChevronLeft className="w-4 h-4" strokeWidth={2} aria-hidden="true" />{lv.previous}
            </Button>
            <span className="font-mono tabular-nums">{safePage + 1} / {pages}</span>
            <Button variant="secondary" size="sm" disabled={safePage >= pages - 1} onClick={() => setPage(safePage + 1)}>
              {lv.next}<ChevronRight className="w-4 h-4" strokeWidth={2} aria-hidden="true" />
            </Button>
          </div>
        </div>
      )}

      <LeadFormDialog
        open={formOpen}
        onClose={() => { setFormOpen(false); if (params.get("new")) router.replace(`/${lang}/admin/leads`); }}
        lead={editing}
        options={options}
        t={t}
        defaultOwnerId={me}
      />

      <Dialog
        open={!!confirm} onClose={() => setConfirm(null)} size="sm" closeLabel={lv.cancel}
        title={fill(lv.confirmDeleteTitle, { count: confirm?.length ?? 0 })}
        footer={<>
          <Button variant="secondary" onClick={() => setConfirm(null)}>{lv.cancel}</Button>
          <Button variant="danger" loading={pending} onClick={() => confirm && remove(confirm)}>{lv.delete}</Button>
        </>}
      >
        <p className="text-body-sm text-slate-gray">{lv.confirmDeleteText}</p>
      </Dialog>
    </main>
  );
}

function BulkMenu({ label, items, onPick }: { label: string; items: { value: string; label: string }[]; onPick: (v: string) => void }) {
  return (
    <Popover
      align="start"
      panelClassName="w-52 p-1.5 max-h-72 overflow-y-auto"
      trigger={() => <button type="button" className="px-3 py-1.5 rounded hover:bg-midnight-navy-hover font-label text-label-sm">{label}</button>}
    >
      {(close) => (
        <ul>
          {items.map((i) => (
            <li key={i.value}>
              <button type="button" onClick={() => { close(); onPick(i.value); }} className="w-full px-3 py-2 rounded hover:bg-surface-subtle text-start text-body-sm text-midnight-navy">{i.label}</button>
            </li>
          ))}
        </ul>
      )}
    </Popover>
  );
}
