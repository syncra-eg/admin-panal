"use client";

import { Check, ChevronDown } from "lucide-react";
import { Popover } from "./popover";

/** A filter chip with a checkbox list. Shows how many values are picked. */
export function MultiFilter({
  label, options, value, onChange,
}: {
  label: string;
  options: { value: string; label: string; count?: number }[];
  value: string[];
  onChange: (next: string[]) => void;
}) {
  const active = value.length > 0;
  return (
    <Popover
      align="start"
      panelClassName="w-60 p-1.5 max-h-80 overflow-y-auto"
      trigger={(open) => (
        <button
          type="button"
          aria-expanded={open}
          className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full border text-label-sm transition-colors ${
            active ? "bg-electric-blue-container border-electric-blue text-electric-blue-text" : "bg-surface border-border-subtle text-midnight-navy hover:border-electric-blue"
          }`}
        >
          {label}
          {active && <span className="min-w-4 h-4 px-1 rounded-full bg-electric-blue text-on-primary font-mono text-[10px] inline-flex items-center justify-center">{value.length}</span>}
          <ChevronDown className="w-3.5 h-3.5 opacity-70" strokeWidth={2} aria-hidden="true" />
        </button>
      )}
    >
      {() => (
        <ul role="listbox" aria-multiselectable="true">
          {options.map((o) => {
            const on = value.includes(o.value);
            return (
              <li key={o.value}>
                <button
                  type="button"
                  role="option"
                  aria-selected={on}
                  onClick={() => onChange(on ? value.filter((v) => v !== o.value) : [...value, o.value])}
                  className="w-full flex items-center gap-2.5 px-2.5 py-1.5 rounded hover:bg-surface-subtle text-start"
                >
                  <span className={`w-4 h-4 rounded-sm border flex items-center justify-center shrink-0 ${on ? "bg-primary border-primary text-on-primary" : "border-border-strong"}`}>
                    {on && <Check className="w-3 h-3" strokeWidth={3} aria-hidden="true" />}
                  </span>
                  <span className="flex-1 text-body-sm text-midnight-navy truncate">{o.label}</span>
                  {o.count !== undefined && <span className="font-mono text-label-sm text-slate-gray tabular-nums">{o.count}</span>}
                </button>
              </li>
            );
          })}
        </ul>
      )}
    </Popover>
  );
}

/** Underlined tabs, e.g. saved views */
export function Tabs<T extends string>({ tabs, value, onChange }: { tabs: { value: T; label: string; count?: number }[]; value: T; onChange: (v: T) => void }) {
  return (
    <div role="tablist" className="flex items-center gap-1 border-b border-border-subtle overflow-x-auto">
      {tabs.map((tab) => {
        const on = tab.value === value;
        return (
          <button
            key={tab.value} type="button" role="tab" aria-selected={on} onClick={() => onChange(tab.value)}
            className={`px-3 py-2 -mb-px border-b-2 font-label text-label-lg whitespace-nowrap transition-colors ${on ? "border-electric-blue text-electric-blue-text" : "border-transparent text-slate-gray hover:text-midnight-navy"}`}
          >
            {tab.label}
            {tab.count !== undefined && <span className="ms-1.5 font-mono text-label-sm tabular-nums opacity-80">{tab.count}</span>}
          </button>
        );
      })}
    </div>
  );
}

/** Download rows as a CSV file Excel opens correctly (UTF-8 BOM for Arabic). */
export function downloadCsv(name: string, rows: (string | number)[][]) {
  const csv = rows.map((r) => r.map((c) => `"${String(c ?? "").replace(/"/g, '""')}"`).join(",")).join("\r\n");
  const url = URL.createObjectURL(new Blob(["\uFEFF" + csv], { type: "text/csv;charset=utf-8" }));
  const a = Object.assign(document.createElement("a"), { href: url, download: name });
  a.click();
  URL.revokeObjectURL(url);
}
