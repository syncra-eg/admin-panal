"use client";

import { Plus, Trash2 } from "lucide-react";
import type { Dictionary } from "@/i18n/dictionaries";
import type { LineItem } from "@/lib/db/types";
import { itemsTotal } from "@/lib/db/derive";
import { money } from "@/lib/format";
import { inputClass } from "@/components/ui/kit";
import type { FinanceOptions } from "./options";

export function ItemsEditor({ items, onChange, discount, onDiscount, services, lang, fn }: {
  items: LineItem[]; onChange: (items: LineItem[]) => void; discount: number; onDiscount: (n: number) => void;
  services: FinanceOptions["services"]; lang: string; fn: Dictionary["fn"];
}) {
  const set = (i: number, patch: Partial<LineItem>) => onChange(items.map((it, j) => (j === i ? { ...it, ...patch } : it)));
  const subtotal = itemsTotal(items);
  return (
    <div className="flex flex-col gap-3">
      <div className="rounded border border-border-subtle overflow-hidden">
        <div className="grid grid-cols-[1fr_64px_110px_96px_32px] gap-2 px-3 py-2 bg-surface-subtle text-label-sm text-slate-gray font-label">
          <span>{fn.description}</span><span>{fn.qty}</span><span>{fn.price}</span><span className="text-end">{fn.amount}</span><span />
        </div>
        {items.map((it, i) => (
          <div key={i} className="grid grid-cols-[1fr_64px_110px_96px_32px] gap-2 px-3 py-2 border-t border-border-subtle items-center">
            <input aria-label={fn.description} value={it.description} onChange={(e) => set(i, { description: e.target.value })} className={inputClass} />
            <input aria-label={fn.qty} type="number" min={1} value={it.qty} onChange={(e) => set(i, { qty: Number(e.target.value) })} className={`${inputClass} font-mono`} dir="ltr" />
            <input aria-label={fn.price} type="number" min={0} step={100} value={it.price} onChange={(e) => set(i, { price: Number(e.target.value) })} className={`${inputClass} font-mono`} dir="ltr" />
            <span className="text-end font-mono text-body-sm tabular-nums">{money((it.qty || 0) * (it.price || 0), lang)}</span>
            <button type="button" aria-label={fn.removeItem} title={fn.removeItem} disabled={items.length === 1} onClick={() => onChange(items.filter((_, j) => j !== i))}
              className="w-8 h-8 rounded flex items-center justify-center text-slate-gray hover:text-danger hover:bg-danger-container disabled:opacity-30"><Trash2 className="w-4 h-4" /></button>
          </div>
        ))}
      </div>
      <div className="flex items-center gap-2 flex-wrap">
        <button type="button" onClick={() => onChange([...items, { description: "", qty: 1, price: 0 }])} className="inline-flex items-center gap-1.5 font-label text-label-sm text-electric-blue-text hover:underline"><Plus className="w-4 h-4" />{fn.addItem}</button>
        {services.length > 0 && (
          <select aria-label={fn.addService} value="" onChange={(e) => { const s = services.find((x) => x.id === e.target.value); if (s) onChange([...items.filter((x) => x.description.trim()), { description: s.name, qty: 1, price: s.price }]); }}
            className="ms-auto text-label-sm border border-border-subtle rounded px-2 py-1 bg-surface">
            <option value="">+ {fn.addService}</option>
            {services.map((s) => <option key={s.id} value={s.id}>{s.name} · {money(s.price, lang)}</option>)}
          </select>
        )}
      </div>
      <dl className="ms-auto w-72 flex flex-col gap-1.5 text-body-sm">
        <div className="flex justify-between"><dt className="text-slate-gray">{fn.subtotal}</dt><dd className="font-mono tabular-nums">{money(subtotal, lang)}</dd></div>
        <div className="flex justify-between items-center"><dt className="text-slate-gray">{fn.discountPct}</dt>
          <dd><input type="number" min={0} max={100} value={discount} onChange={(e) => onDiscount(Math.min(100, Math.max(0, Number(e.target.value) || 0)))} className={`${inputClass} w-20 py-1 font-mono text-end`} dir="ltr" aria-label={fn.discountPct} /></dd></div>
        <div className="flex justify-between pt-2 border-t border-border-subtle font-semibold"><dt>{fn.total}</dt><dd className="font-mono tabular-nums">{money(itemsTotal(items, discount), lang)}</dd></div>
      </dl>
    </div>
  );
}
