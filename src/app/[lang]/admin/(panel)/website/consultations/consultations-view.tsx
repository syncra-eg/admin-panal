"use client";

import Link from "next/link";
import { useState } from "react";
import { Inbox, Mail, Phone, Search } from "lucide-react";
import type { Dictionary } from "@/i18n/dictionaries";
import type { Lead } from "@/lib/db/types";
import { dateLong, relative } from "@/lib/format";
import { label } from "@/lib/labels";
import { stageTone } from "@/lib/tones";
import { Badge, Empty } from "@/components/ui/kit";
import { Tabs } from "@/components/ui/filters";

type Tab = "new" | "all";

export function ConsultationsView({ lang, now, leads, t }: { lang: string; now: number; leads: Lead[]; t: { web: Dictionary["web"]; enums: Dictionary["enums"] } }) {
  const { web, enums } = t;
  const fresh = leads.filter((l) => l.stage === "new");
  const [tab, setTab] = useState<Tab>(fresh.length ? "new" : "all");
  const [q, setQ] = useState("");
  const needle = q.trim().toLowerCase();
  const list = (tab === "new" ? fresh : leads).filter((l) => !needle || `${l.company} ${l.contactName} ${l.email} ${l.phone} ${l.notes}`.toLowerCase().includes(needle));

  return (
    <main className="p-6 flex flex-col gap-5 min-w-0">
      <div className="flex items-center justify-between gap-3 flex-wrap">
        <p className="text-body-sm text-slate-gray">{web.consHint}</p>
        <div className="relative w-72">
          <Search className="w-4 h-4 text-slate-gray absolute start-3 top-1/2 -translate-y-1/2" aria-hidden="true" />
          <input type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder={web.consSearch} aria-label={web.consSearch} className="w-full ps-9 pe-3 py-2 rounded border border-border-subtle bg-surface text-body-sm focus:outline-none focus:ring-2 focus:ring-electric-blue" />
        </div>
      </div>
      <Tabs value={tab} onChange={setTab} tabs={[{ value: "new", label: web.tabNew, count: fresh.length }, { value: "all", label: web.tabAll, count: leads.length }]} />

      {list.length === 0 && <Empty icon={<Inbox className="w-5 h-5" />} title={web.consEmpty} text={web.consEmptyText} />}
      <ul className="flex flex-col gap-3">
        {list.map((l) => (
          <li key={l.id} className="bg-surface border border-border-subtle rounded-md p-5 flex flex-col gap-3">
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <h3 className="font-headline text-title-md">{l.contactName || l.company}</h3>
                {l.contactName && l.company !== l.contactName && <p className="text-body-sm text-slate-gray">{l.company}</p>}
              </div>
              <div className="flex items-center gap-3 shrink-0">
                <time dateTime={l.createdAt} title={dateLong(l.createdAt, lang)} className="text-label-sm text-slate-gray">{relative(l.createdAt, lang, now)}</time>
                <Badge tone={stageTone[l.stage]}>{label(enums, "stage", l.stage)}</Badge>
              </div>
            </div>
            {l.notes && <p dir="auto" className="text-body-sm whitespace-pre-line break-words">{l.notes}</p>}
            <div className="flex items-center gap-x-5 gap-y-2 flex-wrap text-body-sm">
              {l.email && <a href={`mailto:${l.email}`} className="inline-flex items-center gap-1.5 text-electric-blue-text hover:underline"><Mail className="w-4 h-4" aria-hidden="true" /><span dir="ltr">{l.email}</span></a>}
              {l.phone && <a href={`tel:${l.phone.replace(/[^\d+]/g, "")}`} className="inline-flex items-center gap-1.5 text-electric-blue-text hover:underline"><Phone className="w-4 h-4" aria-hidden="true" /><span dir="ltr">{l.phone}</span></a>}
              <Link href={`/${lang}/admin/leads/${l.id}`} className="ms-auto font-label text-label-lg text-electric-blue-text hover:underline">{web.openLead}</Link>
            </div>
          </li>
        ))}
      </ul>
    </main>
  );
}
