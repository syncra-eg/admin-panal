"use server";

import { refresh } from "next/cache";
import { mutate, newId } from "@/lib/db/store";
import { itemsTotal } from "@/lib/db/derive";
import type { Invoice, LineItem, Payment, PaymentMethod, Quote } from "@/lib/db/types";
import { guard } from "./guard";

const year = () => new Date().getFullYear();
const nextNumber = (prefix: string, existing: string[]) => {
  const max = existing
    .filter((n) => n.startsWith(`${prefix}-${year()}-`))
    .reduce((m, n) => Math.max(m, Number(n.split("-")[2]) || 0), 0);
  return `${prefix}-${year()}-${String(max + 1).padStart(3, "0")}`;
};
const cleanItems = (items: LineItem[]) =>
  items.filter((i) => i.description.trim()).map((i) => ({ description: i.description.trim(), qty: Math.max(1, Number(i.qty) || 1), price: Math.max(0, Number(i.price) || 0) }));

export type QuoteInput = Pick<Quote, "leadId" | "clientId" | "items" | "discount" | "validUntil" | "notes"> & { status?: Quote["status"] };
export type InvoiceInput = Pick<Invoice, "clientId" | "projectId" | "items" | "discount" | "dueDate" | "notes" | "issueDate">;

export async function saveQuote(id: string | null, input: QuoteInput) {
  const { user, unitId } = await guard();
  const items = cleanItems(input.items);
  if (!items.length || (!input.leadId && !input.clientId)) return { ok: false as const, error: "required" };
  const quoteId = await mutate((db) => {
    if (id) {
      const q = db.quotes.find((x) => x.id === id && x.unitId === unitId);
      if (q) Object.assign(q, { ...input, items, discount: Math.min(100, Math.max(0, input.discount || 0)) });
      return id;
    }
    const now = new Date().toISOString();
    const q: Quote = {
      id: newId("q"), unitId, number: nextNumber("Q", db.quotes.map((x) => x.number)), leadId: input.leadId, clientId: input.clientId,
      items, discount: Math.min(100, Math.max(0, input.discount || 0)), status: input.status ?? "draft", issueDate: now, validUntil: input.validUntil, notes: input.notes,
    };
    db.quotes.unshift(q);
    // A quote for a lead moves the deal to "Quote sent" when it is sent
    if (q.status === "sent" && q.leadId) {
      const lead = db.leads.find((l) => l.id === q.leadId);
      if (lead && ["new", "contacted", "audit"].includes(lead.stage)) {
        lead.stage = "quote";
        lead.stageChangedAt = now;
        lead.value = itemsTotal(items, q.discount);
      }
      db.activities.push({ id: newId("act"), unitId, leadId: q.leadId, clientId: null, projectId: null, type: "system", text: "", meta: { event: "quote_sent", name: q.number }, userId: user.id, at: now });
    }
    return q.id;
  });
  refresh();
  return { ok: true as const, data: { id: quoteId } };
}

export async function setQuoteStatus(id: string, status: Quote["status"]) {
  const { user, unitId } = await guard();
  await mutate((db) => {
    const q = db.quotes.find((x) => x.id === id && x.unitId === unitId);
    if (!q) return;
    const now = new Date().toISOString();
    q.status = status;
    const lead = q.leadId ? db.leads.find((l) => l.id === q.leadId) : null;
    if (status === "sent") {
      q.issueDate = now;
      if (lead && ["new", "contacted", "audit"].includes(lead.stage)) { lead.stage = "quote"; lead.stageChangedAt = now; lead.value = itemsTotal(q.items, q.discount); }
      db.activities.push({ id: newId("act"), unitId, leadId: q.leadId, clientId: q.clientId, projectId: null, type: "system", text: "", meta: { event: "quote_sent", name: q.number }, userId: user.id, at: now });
    }
    if (status === "accepted" && lead && lead.stage !== "won") { lead.stage = "negotiation"; lead.stageChangedAt = now; }
  });
  refresh();
  return { ok: true as const };
}

export async function deleteQuote(id: string) {
  const { unitId } = await guard();
  await mutate((db) => { db.quotes = db.quotes.filter((x) => !(x.id === id && x.unitId === unitId)); });
  refresh();
  return { ok: true as const };
}

/** Accepted quote -> draft invoice for the same client (creates the client from the lead if needed). */
export async function invoiceFromQuote(quoteId: string) {
  const { unitId } = await guard();
  const id = await mutate((db) => {
    const q = db.quotes.find((x) => x.id === quoteId && x.unitId === unitId);
    if (!q) return null;
    let clientId = q.clientId;
    if (!clientId && q.leadId) {
      const lead = db.leads.find((l) => l.id === q.leadId);
      if (lead?.clientId) clientId = lead.clientId;
      else if (lead) {
        clientId = newId("cl");
        db.clients.unshift({ id: clientId, unitId, name: lead.company, contactName: lead.contactName, phone: lead.phone, email: lead.email, city: lead.city, industry: lead.industry, driveUrl: "", leadId: lead.id, status: "active", createdAt: new Date().toISOString() });
        lead.clientId = clientId;
      }
    }
    if (!clientId) return null;
    const now = new Date();
    const inv: Invoice = {
      id: newId("inv"), unitId, number: nextNumber("INV", db.invoices.map((x) => x.number)), clientId, projectId: null,
      items: q.items, discount: q.discount, sent: false, issueDate: now.toISOString(), dueDate: new Date(now.getTime() + 7 * 86_400_000).toISOString(), notes: `From ${q.number}`,
    };
    db.invoices.unshift(inv);
    q.status = "accepted";
    return inv.id;
  });
  refresh();
  return id ? { ok: true as const, data: { id } } : { ok: false as const, error: "missing" };
}

export async function saveInvoice(id: string | null, input: InvoiceInput & { send?: boolean }) {
  const { user, unitId } = await guard();
  const items = cleanItems(input.items);
  if (!items.length || !input.clientId) return { ok: false as const, error: "required" };
  const invoiceId = await mutate((db) => {
    const discount = Math.min(100, Math.max(0, input.discount || 0));
    if (id) {
      const inv = db.invoices.find((x) => x.id === id && x.unitId === unitId);
      if (inv) Object.assign(inv, { ...input, items, discount, sent: inv.sent || !!input.send });
      return id;
    }
    const inv: Invoice = {
      id: newId("inv"), unitId, number: nextNumber("INV", db.invoices.map((x) => x.number)), clientId: input.clientId, projectId: input.projectId,
      items, discount, sent: !!input.send, issueDate: input.issueDate || new Date().toISOString(), dueDate: input.dueDate, notes: input.notes,
    };
    db.invoices.unshift(inv);
    if (inv.sent) db.activities.push({ id: newId("act"), unitId, leadId: null, clientId: inv.clientId, projectId: inv.projectId, type: "system", text: "", meta: { event: "invoice_sent", name: inv.number }, userId: user.id, at: new Date().toISOString() });
    return inv.id;
  });
  refresh();
  return { ok: true as const, data: { id: invoiceId } };
}

export async function sendInvoice(id: string) {
  const { user, unitId } = await guard();
  await mutate((db) => {
    const inv = db.invoices.find((x) => x.id === id && x.unitId === unitId);
    if (!inv || inv.sent) return;
    inv.sent = true;
    db.activities.push({ id: newId("act"), unitId, leadId: null, clientId: inv.clientId, projectId: inv.projectId, type: "system", text: "", meta: { event: "invoice_sent", name: inv.number }, userId: user.id, at: new Date().toISOString() });
  });
  refresh();
  return { ok: true as const };
}

export async function deleteInvoice(id: string) {
  const { unitId } = await guard();
  const res = await mutate((db) => {
    if (db.payments.some((p) => p.invoiceId === id)) return "hasPayments";
    db.invoices = db.invoices.filter((x) => !(x.id === id && x.unitId === unitId));
    return "deleted";
  });
  refresh();
  return res === "deleted" ? { ok: true as const } : { ok: false as const, error: res };
}

export async function recordPayment(input: { invoiceId: string; amount: number; method: PaymentMethod; date: string; reference: string }) {
  const { user, unitId } = await guard();
  if (!(input.amount > 0)) return { ok: false as const, error: "amount" };
  await mutate((db) => {
    const inv = db.invoices.find((x) => x.id === input.invoiceId && x.unitId === unitId);
    if (!inv) return;
    const p: Payment = { id: newId("pay"), unitId, invoiceId: inv.id, amount: Math.round(input.amount), method: input.method, date: input.date || new Date().toISOString(), reference: input.reference.trim() };
    db.payments.unshift(p);
    inv.sent = true;
    const client = db.clients.find((c) => c.id === inv.clientId);
    db.activities.push({ id: newId("act"), unitId, leadId: null, clientId: inv.clientId, projectId: inv.projectId, type: "system", text: "", meta: { event: "payment", name: client?.name ?? inv.number, amount: p.amount }, userId: user.id, at: new Date().toISOString() });
    db.notifications.unshift({ id: newId("n"), unitId, kind: "payment_received", subject: client?.name ?? inv.number, amount: p.amount, href: "/payments", read: true, at: new Date().toISOString() });
  });
  refresh();
  return { ok: true as const };
}

export async function deletePayment(id: string) {
  const { unitId } = await guard();
  const removed = await mutate((db) => {
    const p = db.payments.find((x) => x.id === id && x.unitId === unitId) ?? null;
    db.payments = db.payments.filter((x) => x !== p);
    return p;
  });
  refresh();
  return { ok: true as const, data: { removed } };
}

export async function restorePayment(p: Payment) {
  const { unitId } = await guard();
  if (p.unitId !== unitId) return { ok: false as const, error: "unit" };
  await mutate((db) => { if (!db.payments.some((x) => x.id === p.id)) db.payments.unshift(p); });
  refresh();
  return { ok: true as const };
}
