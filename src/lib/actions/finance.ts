"use server";

import { refresh } from "next/cache";
import { api, attempt } from "@/lib/api";
import type { Invoice, LineItem, PaymentMethod, Quote } from "@/lib/db/types";

const cleanItems = (items: LineItem[]) =>
  items.filter((i) => i.description.trim()).map((i) => ({ description: i.description.trim(), qty: Math.max(1, Number(i.qty) || 1), price: Math.max(0, Number(i.price) || 0) }));
const cleanDiscount = (discount: number) => Math.min(100, Math.max(0, discount || 0));

export type QuoteInput = Pick<Quote, "leadId" | "clientId" | "items" | "discount" | "validUntil" | "notes"> & { status?: "draft" | "sent" };
export type InvoiceInput = Pick<Invoice, "clientId" | "projectId" | "items" | "discount" | "dueDate" | "notes" | "issueDate">;

export async function saveQuote(id: string | null, input: QuoteInput) {
  const body = { ...input, items: cleanItems(input.items), discount: cleanDiscount(input.discount) };
  const res = await attempt(async () => (id ? (await api("PATCH", `/quotes/${id}`, body), { id }) : api<{ id: string }>("POST", "/quotes", body)));
  refresh();
  return res;
}

export async function setQuoteStatus(id: string, status: Quote["status"]) {
  await api("PATCH", `/quotes/${id}/status`, { status });
  refresh();
}

export async function deleteQuote(id: string) {
  await api("DELETE", `/quotes/${id}`);
  refresh();
}

/** Accepted quote -> draft invoice for the same client (creates the client from the lead if needed). */
export async function invoiceFromQuote(quoteId: string) {
  const res = await attempt(() => api<{ id: string }>("POST", `/quotes/${quoteId}/invoice`));
  refresh();
  return res;
}

export async function saveInvoice(id: string | null, input: InvoiceInput & { send?: boolean }) {
  const body = { ...input, items: cleanItems(input.items), discount: cleanDiscount(input.discount) };
  const res = await attempt(async () => (id ? (await api("PATCH", `/invoices/${id}`, body), { id }) : api<{ id: string }>("POST", "/invoices", body)));
  refresh();
  return res;
}

export async function sendInvoice(id: string) {
  await api("POST", `/invoices/${id}/send`);
  refresh();
}

/** Refused with "hasPayments" once money was received. */
export async function deleteInvoice(id: string) {
  const res = await attempt(() => api("DELETE", `/invoices/${id}`));
  refresh();
  return res;
}

export async function recordPayment(input: { invoiceId: string; amount: number; method: PaymentMethod; date: string; reference: string }) {
  const { invoiceId, ...payment } = input;
  await api("POST", `/invoices/${invoiceId}/payments`, { ...payment, amount: Math.max(1, Math.round(payment.amount)), reference: payment.reference.trim() });
  refresh();
}

export async function deletePayment(id: string) {
  await api("DELETE", `/payments/${id}`);
  refresh();
}

/** Puts a deleted payment back (for the "Undo" button). */
export async function restorePayment(id: string) {
  await api("POST", "/payments/restore", { ids: [id] });
  refresh();
}
