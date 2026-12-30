import type { DB, Invoice, InvoiceStatus, LineItem, Payment, Quote } from "./types";

export const itemsTotal = (items: LineItem[], discount = 0) =>
  Math.round(items.reduce((sum, i) => sum + i.qty * i.price, 0) * (1 - discount / 100));

export const quoteTotal = (q: Quote) => itemsTotal(q.items, q.discount);
export const invoiceTotal = (inv: Invoice) => itemsTotal(inv.items, inv.discount);

export const invoicePaid = (inv: Invoice, payments: Payment[]) =>
  payments.filter((p) => p.invoiceId === inv.id).reduce((sum, p) => sum + p.amount, 0);

export function invoiceStatus(inv: Invoice, payments: Payment[], now = Date.now()): InvoiceStatus {
  const total = invoiceTotal(inv);
  const paid = invoicePaid(inv, payments);
  if (total > 0 && paid >= total) return "paid";
  if (!inv.sent) return "draft";
  if (new Date(inv.dueDate).getTime() < now) return "overdue";
  return paid > 0 ? "partial" : "sent";
}

const sameDay = (a: Date, b: Date) => a.toDateString() === b.toDateString();
export const isToday = (iso: string | null, now = new Date()) => !!iso && sameDay(new Date(iso), now);
export const isPast = (iso: string | null, now = Date.now()) => !!iso && new Date(iso).getTime() < now;

/** Keep only one unit's records. This is the rule the MySQL data layer must enforce too. */
export function scope(db: DB, unitId: string) {
  const own = <T extends { unitId: string }>(rows: T[]) => rows.filter((r) => r.unitId === unitId);
  return {
    users: db.users.filter((u) => u.unitIds.includes(unitId as never)),
    leads: own(db.leads),
    activities: own(db.activities),
    clients: own(db.clients),
    projects: own(db.projects),
    tasks: own(db.tasks),
    services: own(db.services),
    quotes: own(db.quotes),
    invoices: own(db.invoices),
    payments: own(db.payments),
    imports: own(db.imports),
    notifications: own(db.notifications),
    settings: db.settings,
    units: db.units,
  };
}
export type Scoped = ReturnType<typeof scope>;
