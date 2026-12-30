import type { ReactNode } from "react";
import type { Dictionary } from "@/i18n/dictionaries";
import type { LineItem } from "@/lib/db/types";
import { itemsTotal } from "@/lib/db/derive";
import { money } from "@/lib/format";

/** The printable quote / invoice page. Print styles hide the app shell (see globals.css @media print). */
export type Company = { name: string; email: string; phone: string; address: string };

export function DocSheet({ kind, number, party, contact, meta, items, discount, notes, footer, company, lang, fn }: {
  kind: "quote" | "invoice"; number: string; party: string; contact: string; meta: { label: string; value: string }[];
  items: LineItem[]; discount: number; notes: string; footer?: ReactNode; company: Company; lang: string; fn: Dictionary["fn"];
}) {
  const subtotal = itemsTotal(items);
  const total = itemsTotal(items, discount);
  return (
    <article className="doc-sheet bg-white border border-border-subtle rounded-md p-10 shadow-sm max-w-[820px] w-full mx-auto">
      <header className="flex items-start justify-between gap-6 pb-8 border-b border-border-subtle">
        <div>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/brand/logo-horizontal-color.svg" alt="Syncra" className="h-8 w-auto" />
          <p className="mt-3 text-body-sm font-medium">{company.name}</p>
          <p className="text-body-sm text-slate-gray">{company.address}</p>
          <p className="text-body-sm text-slate-gray" dir="ltr">{[company.email, company.phone].filter(Boolean).join(" · ")}</p>
        </div>
        <div className="text-end">
          <p className="font-headline text-headline-lg uppercase tracking-wide text-midnight-navy">{kind === "quote" ? fn.quote : fn.invoice}</p>
          <p className="font-mono text-body-md mt-1" dir="ltr">{number}</p>
        </div>
      </header>
      <section className="grid grid-cols-2 gap-6 py-6">
        <div>
          <p className="text-label-sm text-slate-gray uppercase tracking-wide">{fn.billTo}</p>
          <p className="font-label text-label-lg mt-1">{party}</p>
          {contact && <p className="text-body-sm text-slate-gray">{contact}</p>}
        </div>
        <dl className="grid grid-cols-2 gap-y-1 text-body-sm">
          {meta.map((m) => <div key={m.label} className="contents"><dt className="text-slate-gray">{m.label}</dt><dd className="text-end">{m.value}</dd></div>)}
        </dl>
      </section>
      <table className="w-full text-body-sm">
        <thead><tr className="border-y border-border-subtle text-slate-gray">
          <th className="py-2 text-start font-label">{fn.description}</th><th className="py-2 text-center font-label w-16">{fn.qty}</th>
          <th className="py-2 text-end font-label w-32">{fn.price}</th><th className="py-2 text-end font-label w-32">{fn.amount}</th>
        </tr></thead>
        <tbody>
          {items.map((it, i) => (
            <tr key={i} className="border-b border-border-subtle">
              <td className="py-3">{it.description}</td><td className="py-3 text-center font-mono">{it.qty}</td>
              <td className="py-3 text-end font-mono tabular-nums">{money(it.price, lang)}</td><td className="py-3 text-end font-mono tabular-nums">{money(it.qty * it.price, lang)}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <dl className="ms-auto mt-4 w-72 flex flex-col gap-1.5 text-body-sm">
        <div className="flex justify-between"><dt className="text-slate-gray">{fn.subtotal}</dt><dd className="font-mono tabular-nums">{money(subtotal, lang)}</dd></div>
        {discount > 0 && <div className="flex justify-between"><dt className="text-slate-gray">{fn.discount} ({discount}%)</dt><dd className="font-mono tabular-nums">− {money(subtotal - total, lang)}</dd></div>}
        <div className="flex justify-between pt-2 border-t border-midnight-navy text-body-lg font-semibold"><dt>{fn.total}</dt><dd className="font-mono tabular-nums">{money(total, lang)}</dd></div>
        {footer}
      </dl>
      {notes && <p className="mt-8 text-body-sm text-slate-gray whitespace-pre-line"><span className="block font-label text-midnight-navy mb-1">{fn.notes}</span>{notes}</p>}
      <p className="mt-10 pt-6 border-t border-border-subtle text-center text-label-sm text-slate-gray">{fn.thanks}</p>
    </article>
  );
}

