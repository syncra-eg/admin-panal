"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useMemo, useState, useTransition } from "react";
import { Building2, ExternalLink, MoreHorizontal, Pencil, Plus, Search, Trash2 } from "lucide-react";
import type { Dictionary } from "@/i18n/dictionaries";
import { fill } from "@/i18n/config";
import { deleteClient } from "@/lib/actions/clients";
import type { Client } from "@/lib/db/types";
import { dateLong, money } from "@/lib/format";
import { label } from "@/lib/labels";
import { Badge, Button, Empty } from "@/components/ui/kit";
import { Dialog } from "@/components/ui/dialog";
import { Tabs } from "@/components/ui/filters";
import { Popover } from "@/components/ui/popover";
import { useToast } from "@/components/ui/toast";
import { ClientFormDialog } from "@/components/forms/client-form";

type Row = { client: Client; projects: number; billed: number; due: number; overdue: boolean };
type T = { cl: Dictionary["cl"]; enums: Dictionary["enums"]; lv: Dictionary["lv"] };
const statusTone = { active: "green", paused: "amber", former: "gray" } as const;

export function ClientsView({ lang, rows, t }: { lang: string; rows: Row[]; t: T }) {
  const { cl, enums } = t;
  const router = useRouter();
  const params = useSearchParams();
  const toast = useToast();
  const [pending, start] = useTransition();
  const [q, setQ] = useState("");
  const [status, setStatus] = useState<"all" | Client["status"]>("all");
  const [editing, setEditing] = useState<Client | null>(null);
  const [open, setOpen] = useState(params.get("new") === "1");
  const [confirm, setConfirm] = useState<Client | null>(null);

  const list = useMemo(() => {
    const n = q.trim().toLowerCase();
    return rows.filter((r) => (status === "all" || r.client.status === status) && (!n || `${r.client.name} ${r.client.contactName} ${r.client.phone} ${r.client.email}`.toLowerCase().includes(n)));
  }, [rows, q, status]);
  const count = (s: Client["status"]) => rows.filter((r) => r.client.status === s).length;

  return (
    <main className="p-6 flex flex-col gap-4">
      <div className="flex items-center justify-between gap-4 flex-wrap">
        <Tabs value={status} onChange={setStatus} tabs={[
          { value: "all", label: cl.all, count: rows.length },
          { value: "active", label: label(enums, "client", "active"), count: count("active") },
          { value: "paused", label: label(enums, "client", "paused"), count: count("paused") },
          { value: "former", label: label(enums, "client", "former"), count: count("former") },
        ]} />
        <div className="flex items-center gap-2">
          <div className="relative w-64">
            <Search className="w-4 h-4 text-slate-gray absolute start-3 top-1/2 -translate-y-1/2" strokeWidth={2} aria-hidden="true" />
            <input type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder={cl.search} className="w-full ps-9 pe-3 py-2 rounded border border-border-subtle bg-surface text-body-sm focus:outline-none focus:ring-2 focus:ring-electric-blue" />
          </div>
          <Button onClick={() => { setEditing(null); setOpen(true); }}><Plus className="w-4 h-4" strokeWidth={2} aria-hidden="true" />{cl.add}</Button>
        </div>
      </div>

      <div className={`bg-surface border border-border-subtle rounded-md overflow-x-auto ${pending ? "opacity-70" : ""}`}>
        {list.length === 0 ? <Empty icon={<Building2 className="w-6 h-6" />} title={cl.emptyTitle} text={cl.emptyText} /> : (
          <table className="w-full text-body-sm">
            <thead className="bg-surface-subtle border-b border-border-subtle">
              <tr>
                {[cl.colClient, cl.colContact, cl.colProjects, cl.colBilled, cl.colDue, cl.colStatus, cl.colSince, ""].map((h, i) => (
                  <th key={i} className={`px-4 py-3 font-label text-label-sm text-slate-gray ${i >= 2 && i <= 4 ? "text-end" : "text-start"}`}>{h}</th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-border-subtle">
              {list.map(({ client: c, projects, billed, due, overdue }) => (
                <tr key={c.id} className="hover:bg-surface-subtle">
                  <td className="px-4 py-3">
                    <Link href={`/${lang}/admin/clients/${c.id}`} className="flex items-center gap-3 group">
                      <span className="w-9 h-9 rounded bg-electric-blue-container text-electric-blue-text flex items-center justify-center font-label text-label-sm shrink-0">{c.name.slice(0, 2).toUpperCase()}</span>
                      <span>
                        <span className="block font-medium group-hover:text-electric-blue-text">{c.name}</span>
                        <span className="block text-label-sm text-slate-gray">{[c.industry, c.city].filter(Boolean).join(" · ")}</span>
                      </span>
                    </Link>
                  </td>
                  <td className="px-4 py-3">
                    <span className="block">{c.contactName}</span>
                    <span className="block text-label-sm text-slate-gray font-mono" dir="ltr">{c.phone}</span>
                  </td>
                  <td className="px-4 py-3 text-end font-mono tabular-nums">{projects}</td>
                  <td className="px-4 py-3 text-end font-mono tabular-nums whitespace-nowrap">{money(billed, lang)}</td>
                  <td className={`px-4 py-3 text-end font-mono tabular-nums whitespace-nowrap ${overdue ? "text-danger-text font-semibold" : due ? "" : "text-slate-gray"}`}>{money(due, lang)}</td>
                  <td className="px-4 py-3"><Badge tone={statusTone[c.status]}>{label(enums, "client", c.status)}</Badge></td>
                  <td className="px-4 py-3 text-slate-gray whitespace-nowrap">{dateLong(c.createdAt, lang)}</td>
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-1 justify-end">
                      {c.driveUrl && <a href={c.driveUrl} target="_blank" rel="noreferrer" title={cl.openDrive} aria-label={cl.openDrive} className="w-8 h-8 rounded flex items-center justify-center text-slate-gray hover:bg-surface"><ExternalLink className="w-4 h-4" strokeWidth={2} /></a>}
                      <Popover panelClassName="w-40 p-1.5" trigger={() => <button type="button" aria-label={t.lv.actions} className="w-8 h-8 rounded flex items-center justify-center text-slate-gray hover:bg-surface"><MoreHorizontal className="w-4 h-4" strokeWidth={2} /></button>}>
                        {(close) => (
                          <div className="flex flex-col">
                            <button type="button" onClick={() => { close(); router.push(`/${lang}/admin/clients/${c.id}`); }} className="px-3 py-2 rounded hover:bg-surface-subtle text-start font-label text-label-lg">{t.lv.open}</button>
                            <button type="button" onClick={() => { close(); setEditing(c); setOpen(true); }} className="px-3 py-2 rounded hover:bg-surface-subtle text-start font-label text-label-lg inline-flex items-center gap-2"><Pencil className="w-3.5 h-3.5 text-slate-gray" />{cl.edit}</button>
                            <button type="button" onClick={() => { close(); setConfirm(c); }} className="px-3 py-2 rounded hover:bg-danger-container text-danger-text text-start font-label text-label-lg inline-flex items-center gap-2"><Trash2 className="w-3.5 h-3.5" />{cl.delete}</button>
                          </div>
                        )}
                      </Popover>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      <ClientFormDialog open={open} onClose={() => { setOpen(false); if (params.get("new")) router.replace(`/${lang}/admin/clients`); }} client={editing} t={t} />
      <Dialog open={!!confirm} onClose={() => setConfirm(null)} size="sm" title={fill(cl.confirmDelete, { name: confirm?.name ?? "" })} closeLabel={cl.cancel}
        footer={<>
          <Button variant="secondary" onClick={() => setConfirm(null)}>{cl.cancel}</Button>
          <Button variant="danger" loading={pending} onClick={() => start(async () => {
            const res = await deleteClient(confirm!.id);
            setConfirm(null);
            toast(res.data.result === "archived" ? cl.archived : cl.deleted, res.data.result === "archived" ? "info" : "success");
          })}>{cl.delete}</Button>
        </>}>
        <p className="text-body-sm text-slate-gray">{cl.confirmText}</p>
      </Dialog>
    </main>
  );
}
