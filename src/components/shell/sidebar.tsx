"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { ChevronsUpDown, LogOut, Settings, UserRound } from "lucide-react";
import { signOut } from "@/lib/auth/actions";
import { Popover } from "@/components/ui/popover";
import type { Dictionary } from "@/i18n/dictionaries";
import { nav } from "./nav";

export type ShellUser = { name: string; initials: string; role: "admin" | "sales" | "automation" };
type Props = { lang: string; t: Dictionary["common"]; user: ShellUser; counts: Record<string, number> };

const roleKey = { admin: "roleAdmin", sales: "roleSales", automation: "roleAutomation" } as const;

export function Sidebar({ lang, t, user, counts }: Props) {
  const pathname = usePathname();
  const base = `/${lang}/admin`;
  const current = pathname.slice(base.length);
  const isActive = (href: string) =>
    current === href || (href !== "" && current.startsWith(`${href}/`));
  const groups = nav
    .map((group) => ({ ...group, items: group.items.filter((item) => !item.roles || item.roles.includes(user.role)) }))
    .filter((group) => group.items.length > 0);

  const linkClass = (active: boolean) =>
    `flex items-center justify-between gap-2.5 px-3 py-2 rounded font-label text-label-lg transition-colors duration-[120ms] ${
      active ? "bg-primary text-on-primary" : "text-on-dark-muted hover:bg-midnight-navy-hover hover:text-on-dark"
    }`;

  return (
    <aside className="w-[260px] shrink-0 bg-midnight-navy text-on-dark sticky top-0 h-dvh flex flex-col border-e border-midnight-navy-hover">
      <div className="px-5 pt-5 pb-4 flex items-center justify-between shrink-0">
          <Link href={base} aria-label="Syncra">
            <Image src="/brand/logo-horizontal-white.svg" alt="Syncra" width={129} height={32} className="h-8 w-auto select-none" priority unoptimized />
          </Link>
          <span className="font-mono text-label-sm text-on-dark-muted">v0.1</span>
      </div>

      <div className="sx-side-scroll flex-1 min-h-0 overflow-y-auto px-5 pb-5">
        <nav aria-label={t.mainMenu} className="flex flex-col gap-4">
          {groups.map((group, gi) => (
            <div key={gi}>
              {group.label && <p className="px-2.5 mb-1.5 font-label text-label-sm text-on-dark-muted">{t[group.label]}</p>}
              <ul className="flex flex-col gap-1">
                {group.items.map(({ href, label, icon: Icon }) => {
                  const active = isActive(href);
                  const count = counts[href];
                  return (
                    <li key={href}>
                      <Link href={`${base}${href}`} className={linkClass(active)} aria-current={active ? "page" : undefined}>
                        <span className="flex items-center gap-2.5">
                          <Icon className="w-4 h-4" strokeWidth={2} aria-hidden="true" />
                          <span>{t[label]}</span>
                        </span>
                        {count !== undefined && <span className="font-mono text-label-sm tabular-nums">{count}</span>}
                      </Link>
                    </li>
                  );
                })}
              </ul>
            </div>
          ))}
        </nav>
      </div>

      <div className="p-4 border-t border-midnight-navy-hover flex flex-col gap-2 shrink-0">
        <Link href={`${base}/settings`} className={linkClass(isActive("/settings"))}>
          <span className="flex items-center gap-2.5">
            <Settings className="w-4 h-4" strokeWidth={2} aria-hidden="true" />
            <span>{t.settings}</span>
          </span>
        </Link>
        <Popover
          side="top"
          align="start"
          panelClassName="w-[228px] p-1.5 text-midnight-navy"
          trigger={(open) => (
            <button type="button" aria-expanded={open} className="w-full flex items-center gap-3 px-2 py-2 rounded bg-midnight-navy-hover hover:bg-midnight-navy-hover/70 text-start">
              <span className="w-9 h-9 rounded-full bg-primary text-on-primary font-label text-label-sm flex items-center justify-center shrink-0">{user.initials}</span>
              <span className="min-w-0 flex-1">
                <span className="block font-label text-label-lg text-on-dark truncate">{user.name}</span>
                <span className="block font-label text-label-sm text-on-dark-muted">{t[roleKey[user.role]]}</span>
              </span>
              <ChevronsUpDown className="w-4 h-4 text-on-dark-muted shrink-0" strokeWidth={2} aria-hidden="true" />
            </button>
          )}
        >
          {(close) => (
            <div className="flex flex-col">
              <Link href={`${base}/settings`} onClick={close} className="flex items-center gap-2.5 px-3 py-2 rounded hover:bg-surface-subtle font-label text-label-lg">
                <UserRound className="w-4 h-4 text-slate-gray" strokeWidth={2} aria-hidden="true" />
                {t.profile}
              </Link>
              <form action={signOut}>
                <input type="hidden" name="lang" value={lang} />
                <button type="submit" className="w-full flex items-center gap-2.5 px-3 py-2 rounded hover:bg-danger-container text-danger-text font-label text-label-lg">
                  <LogOut className="w-4 h-4" strokeWidth={2} aria-hidden="true" />
                  {t.signOut}
                </button>
              </form>
            </div>
          )}
        </Popover>
      </div>
    </aside>
  );
}
