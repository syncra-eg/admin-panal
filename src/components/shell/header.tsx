"use client";

import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useEffect, useMemo, useRef, useState, useTransition } from "react";
import {
  ArrowLeft, Bell, Building2, Calendar, Check, CheckSquare, ChevronDown, FileText, FolderKanban,
  Plus, Receipt, Search, Users,
} from "lucide-react";
import type { Dictionary } from "@/i18n/dictionaries";
import { fill } from "@/i18n/config";
import { markNotificationsRead } from "@/lib/actions/notifications";
import type { Role } from "@/lib/db/types";
import { money, relative } from "@/lib/format";
import { defaultPeriod, isPeriod, periodLabelKey, periods, type Period } from "@/lib/period";
import { Popover } from "@/components/ui/popover";
import { LangSwitch } from "./lang-switch";

export type SearchItem = { type: "lead" | "client" | "project" | "invoice" | "quote"; label: string; sub: string; href: string };
export type ShellNotification = { id: string; kind: string; subject: string; amount?: number; href: string; read: boolean; at: string };

type Props = {
  lang: string;
  t: Dictionary["common"];
  role: Role;
  titles: Record<string, string>;
  search: SearchItem[];
  notifications: ShellNotification[];
};

const typeIcon = { lead: Users, client: Building2, project: FolderKanban, invoice: Receipt, quote: FileText };
const typeKey = { lead: "typeLead", client: "typeClient", project: "typeProject", invoice: "typeInvoice", quote: "typeQuote" } as const;
const notifKey = {
  invoice_overdue: "nInvoiceOverdue", flow_failed: "nFlowFailed", quote_opened: "nQuoteOpened",
  payment_received: "nPaymentReceived", lead_assigned: "nLeadAssigned", import_done: "nImportDone",
} as const;

/** Pages with a period filter */
const periodPages = new Set(["", "/reports"]);

export function Header({ lang, t, role, titles, search, notifications }: Props) {
  const pathname = usePathname();
  const params = useSearchParams();
  const router = useRouter();
  const base = `/${lang}/admin`;
  const current = pathname.slice(base.length);
  const parts = current.split("/").filter(Boolean);
  const title = titles[current] ?? titles[`/${parts[0] ?? ""}/*`] ?? "";
  // Detail pages (e.g. /leads/<id>) get a back button to their list
  const back = parts.length === 2 && parts[0] !== "website" ? `${base}/${parts[0]}` : null;

  const raw = params.get("period");
  const period: Period = isPeriod(raw) ? raw : defaultPeriod;
  const unread = notifications.filter((n) => !n.read).length;
  const [, startTransition] = useTransition();

  const addItems = [
    { href: "/leads?new=1", label: t.newLead, icon: Users, sales: true },
    { href: "/clients?new=1", label: t.newClient, icon: Building2 },
    { href: "/projects?new=1", label: t.newProject, icon: FolderKanban },
    { href: "/tasks?new=1", label: t.newTask, icon: CheckSquare },
    { href: "/quotes?new=1", label: t.newQuote, icon: FileText, sales: true },
    { href: "/invoices?new=1", label: t.newInvoice, icon: Receipt, sales: true },
  ].filter((item) => !item.sales || role !== "automation");

  return (
    <header className="bg-surface border-b border-border-subtle px-6 h-[68px] flex items-center justify-between gap-4 sticky top-0 z-30">
      <div className="flex items-center gap-3 min-w-0">
        {back && (
          <Link href={back} aria-label={t.back} className="w-9 h-9 shrink-0 rounded border border-border-subtle bg-surface hover:bg-surface-subtle flex items-center justify-center text-slate-gray">
            <ArrowLeft className="w-4 h-4" strokeWidth={2} aria-hidden="true" />
          </Link>
        )}
        <h1 className="font-headline text-title-lg text-midnight-navy truncate">{title}</h1>
        {current === "/reports" && (
          <span className="px-2.5 py-1 rounded-full bg-electric-blue-container text-electric-blue-text font-label text-label-sm shrink-0">{t.techSolutions}</span>
        )}
      </div>

      <div className="flex items-center gap-3">
        <LangSwitch lang={lang} label={t.switchLanguage} />
        <GlobalSearch base={base} t={t} items={search} />

        {periodPages.has(current) && (
          <Popover
            panelClassName="w-48 p-1.5"
            trigger={() => (
              <button type="button" className="inline-flex items-center gap-2 px-3 py-2 rounded border border-border-subtle bg-surface hover:bg-surface-subtle font-label text-label-lg text-midnight-navy">
                <Calendar className="w-4 h-4 text-slate-gray" strokeWidth={2} aria-hidden="true" />
                <span>{t[periodLabelKey[period]]}</span>
                <ChevronDown className="w-4 h-4 text-slate-gray" strokeWidth={2} aria-hidden="true" />
              </button>
            )}
          >
            {(close) => (
              <ul className="flex flex-col">
                {periods.map((p) => (
                  <li key={p}>
                    <button
                      type="button"
                      onClick={() => {
                        close();
                        const next = new URLSearchParams(params);
                        if (p === defaultPeriod) next.delete("period");
                        else next.set("period", p);
                        const qs = next.toString();
                        router.push(`${pathname}${qs ? `?${qs}` : ""}`, { scroll: false });
                      }}
                      className="w-full flex items-center justify-between gap-2 px-3 py-2 rounded hover:bg-surface-subtle font-label text-label-lg text-midnight-navy text-start"
                    >
                      {t[periodLabelKey[p]]}
                      {p === period && <Check className="w-4 h-4 text-electric-blue" strokeWidth={2} aria-hidden="true" />}
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </Popover>
        )}

        <Popover
          panelClassName="w-[340px]"
          trigger={() => (
            <button type="button" aria-label={t.notifications} className="relative w-10 h-10 rounded border border-border-subtle bg-surface hover:bg-surface-subtle flex items-center justify-center text-slate-gray">
              <Bell className="w-4 h-4" strokeWidth={2} aria-hidden="true" />
              {unread > 0 && (
                <span className="absolute -top-1 -end-1 min-w-5 h-5 px-1 rounded-full bg-danger text-on-dark font-mono text-label-sm flex items-center justify-center tabular-nums">{unread}</span>
              )}
            </button>
          )}
        >
          {(close) => (
            <div>
              <div className="flex items-center justify-between px-4 py-3 border-b border-border-subtle">
                <p className="font-headline text-title-md">{t.notifications}</p>
                {unread > 0 && (
                  <button type="button" onClick={() => startTransition(() => markNotificationsRead())} className="font-label text-label-sm text-electric-blue-text hover:underline">
                    {t.markAllRead}
                  </button>
                )}
              </div>
              {notifications.length === 0 ? (
                <p className="px-4 py-6 text-center text-body-sm text-slate-gray">{t.noNotifications}</p>
              ) : (
                <ul className="max-h-[360px] overflow-y-auto py-1">
                  {notifications.map((n) => (
                    <li key={n.id}>
                      <Link href={`${base}${n.href}`} onClick={close} className="flex items-start gap-3 px-4 py-2.5 hover:bg-surface-subtle">
                        <span className={`w-2 h-2 rounded-full mt-1.5 shrink-0 ${n.read ? "bg-border-strong" : "bg-electric-blue"}`} />
                        <span className="min-w-0">
                          <span className={`block text-body-sm ${n.read ? "text-slate-gray" : "text-midnight-navy"}`}>
                            {fill(t[notifKey[n.kind as keyof typeof notifKey]] ?? n.kind, {
                              subject: n.subject,
                              amount: n.amount ? money(n.amount, lang) : "",
                            })}
                          </span>
                          <span className="block text-label-sm text-slate-gray">{relative(n.at, lang)}</span>
                        </span>
                      </Link>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          )}
        </Popover>

        <Popover
          panelClassName="w-56 p-1.5"
          trigger={() => (
            <button type="button" className="inline-flex items-center gap-2 px-4 py-2 rounded bg-primary hover:bg-electric-blue-hover text-on-primary font-label text-label-lg">
              <Plus className="w-4 h-4" strokeWidth={2} aria-hidden="true" />
              <span>{t.add}</span>
              <ChevronDown className="w-3.5 h-3.5" strokeWidth={2} aria-hidden="true" />
            </button>
          )}
        >
          {(close) => (
            <ul className="flex flex-col">
              {addItems.map(({ href, label, icon: Icon }) => (
                <li key={href}>
                  <Link href={`${base}${href}`} onClick={close} className="flex items-center gap-2.5 px-3 py-2 rounded hover:bg-surface-subtle font-label text-label-lg text-midnight-navy">
                    <Icon className="w-4 h-4 text-slate-gray" strokeWidth={2} aria-hidden="true" />
                    {label}
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </Popover>
      </div>
    </header>
  );
}

/** Search box over leads, clients, projects, quotes and invoices. Ctrl+K focuses it. */
function GlobalSearch({ base, t, items }: { base: string; t: Dictionary["common"]; items: SearchItem[] }) {
  const router = useRouter();
  const input = useRef<HTMLInputElement>(null);
  const box = useRef<HTMLDivElement>(null);
  const [q, setQ] = useState("");
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(0);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        input.current?.focus();
        setOpen(true);
      }
    };
    const onDown = (e: MouseEvent) => !box.current?.contains(e.target as Node) && setOpen(false);
    window.addEventListener("keydown", onKey);
    document.addEventListener("mousedown", onDown);
    return () => {
      window.removeEventListener("keydown", onKey);
      document.removeEventListener("mousedown", onDown);
    };
  }, []);

  const results = useMemo(() => {
    const needle = q.trim().toLowerCase().replace(/\s+/g, "");
    if (!needle) return [];
    return items.filter((i) => `${i.label} ${i.sub}`.toLowerCase().replace(/\s+/g, "").includes(needle)).slice(0, 8);
  }, [q, items]);

  const go = (item: SearchItem) => {
    setOpen(false);
    setQ("");
    input.current?.blur();
    router.push(`${base}${item.href}`);
  };

  return (
    <div ref={box} className="relative w-72">
      <Search className="w-4 h-4 text-slate-gray absolute start-3 top-1/2 -translate-y-1/2" strokeWidth={2} aria-hidden="true" />
      <input
        ref={input}
        type="search"
        value={q}
        role="combobox"
        aria-expanded={open && q.length > 0}
        aria-controls="global-search-results"
        onChange={(e) => {
          setQ(e.target.value);
          setActive(0);
          setOpen(true);
        }}
        onFocus={() => setOpen(true)}
        onKeyDown={(e) => {
          if (e.key === "ArrowDown") { e.preventDefault(); setActive((a) => Math.min(a + 1, results.length - 1)); }
          if (e.key === "ArrowUp") { e.preventDefault(); setActive((a) => Math.max(a - 1, 0)); }
          if (e.key === "Enter" && results[active]) { e.preventDefault(); go(results[active]); }
          if (e.key === "Escape") { setOpen(false); input.current?.blur(); }
        }}
        placeholder={t.searchClientsProjectsInvoices}
        className="w-full ps-9 pe-14 py-2 rounded border border-border-subtle bg-page-bg text-body-sm text-midnight-navy placeholder:text-slate-gray focus:outline-none focus:ring-2 focus:ring-electric-blue"
      />
      <kbd className="absolute end-2.5 top-1/2 -translate-y-1/2 px-1.5 py-0.5 rounded-sm bg-surface border border-border-subtle font-mono text-label-sm text-slate-gray">Ctrl+K</kbd>

      {open && q.trim() && (
        <div id="global-search-results" role="listbox" className="absolute top-full mt-2 inset-x-0 z-50 bg-surface border border-border-subtle rounded-md shadow-xl p-1.5 sx-pop">
          {results.length === 0 ? (
            <p className="px-3 py-4 text-center text-body-sm text-slate-gray">{t.noResults}</p>
          ) : (
            results.map((r, i) => {
              const Icon = typeIcon[r.type];
              return (
                <button
                  key={r.href}
                  type="button"
                  role="option"
                  aria-selected={i === active}
                  onMouseEnter={() => setActive(i)}
                  onClick={() => go(r)}
                  className={`w-full flex items-center gap-3 px-3 py-2 rounded text-start ${i === active ? "bg-surface-subtle" : ""}`}
                >
                  <Icon className="w-4 h-4 text-slate-gray shrink-0" strokeWidth={2} aria-hidden="true" />
                  <span className="min-w-0 flex-1">
                    <span className="block font-label text-label-lg text-midnight-navy truncate">{r.label}</span>
                    <span className="block text-label-sm text-slate-gray truncate">{t[typeKey[r.type]]} · {r.sub}</span>
                  </span>
                </button>
              );
            })
          )}
        </div>
      )}
    </div>
  );
}
