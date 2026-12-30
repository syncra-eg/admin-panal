import type { Invoice, InvoiceStatus, LineItem, Payment, Quote } from "./types";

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
