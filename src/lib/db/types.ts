/**
 * Data model for the admin panel.
 *
 * Every business record carries `unitId`: data never crosses business units.
 * These are the shapes the backend (syncra-backend) sends in GET /api/v1/workspace.
 */

export type UnitId = "solutions" | "academy" | "training";
export type ID = string;
/** ISO date-time string, e.g. "2026-12-25T10:30:00.000Z" */
export type ISODate = string;

export type BusinessUnit = { id: UnitId; name: string; active: boolean };

export type Role = "admin" | "sales" | "automation";
export type User = {
  id: ID;
  name: string;
  initials: string;
  email: string;
  role: Role;
  /** Units this user can open. Admins see every unit. */
  unitIds: UnitId[];
  active: boolean;
};

export const leadStages = ["new", "contacted", "audit", "quote", "negotiation", "won", "lost"] as const;
export type LeadStage = (typeof leadStages)[number];

export const leadSources = ["google_maps", "facebook", "instagram", "website", "referral", "whatsapp", "import"] as const;
export type LeadSource = (typeof leadSources)[number];

export type Lead = {
  id: ID;
  unitId: UnitId;
  company: string;
  contactName: string;
  phone: string;
  email: string;
  website: string;
  city: string;
  industry: string;
  source: LeadSource;
  stage: LeadStage;
  /** Service the lead is interested in */
  serviceId: ID | null;
  /** Expected deal value in EGP */
  value: number;
  ownerId: ID;
  tags: string[];
  notes: string;
  lostReason: string | null;
  /** Set when the deal is won and turned into a client */
  clientId: ID | null;
  importId: ID | null;
  createdAt: ISODate;
  /** When the lead entered its current stage */
  stageChangedAt: ISODate;
  lastContactAt: ISODate | null;
  nextFollowUpAt: ISODate | null;
};

export const activityTypes = ["call", "whatsapp", "email", "meeting", "note", "stage", "system"] as const;
export type ActivityType = (typeof activityTypes)[number];

export type Activity = {
  id: ID;
  unitId: UnitId;
  leadId: ID | null;
  clientId: ID | null;
  projectId: ID | null;
  type: ActivityType;
  /** What the user wrote (calls, notes...). Empty for system events, which are described by meta. */
  text: string;
  meta?: {
    event?: "created" | "imported" | "stage" | "converted" | "payment" | "flow_runs" | "quote_sent" | "invoice_sent";
    stage?: LeadStage;
    source?: LeadSource;
    amount?: number;
    count?: number;
    name?: string;
  };
  userId: ID;
  at: ISODate;
};

export type Client = {
  id: ID;
  unitId: UnitId;
  name: string;
  contactName: string;
  phone: string;
  email: string;
  city: string;
  industry: string;
  /** Google Drive folder for the client's files */
  driveUrl: string;
  leadId: ID | null;
  status: "active" | "paused" | "former";
  createdAt: ISODate;
};

export const projectStages = ["discovery", "build", "testing", "live", "support"] as const;
export type ProjectStage = (typeof projectStages)[number];

export type Project = {
  id: ID;
  unitId: UnitId;
  clientId: ID;
  serviceId: ID | null;
  name: string;
  stage: ProjectStage;
  /** 0-100 */
  progress: number;
  value: number;
  ownerId: ID;
  startDate: ISODate;
  dueDate: ISODate;
  driveUrl: string;
  /** n8n workflow names linked to this project */
  automations: { name: string; status: "active" | "paused" | "error"; runs: number }[];
  createdAt: ISODate;
};

export const taskStatuses = ["todo", "doing", "review", "done"] as const;
export type TaskStatus = (typeof taskStatuses)[number];
export type Priority = "low" | "medium" | "high";

export type Task = {
  id: ID;
  unitId: UnitId;
  projectId: ID | null;
  leadId: ID | null;
  title: string;
  status: TaskStatus;
  priority: Priority;
  assigneeId: ID;
  dueDate: ISODate | null;
  createdAt: ISODate;
};

export type Service = {
  id: ID;
  unitId: UnitId;
  name: string;
  description: string;
  /** Starting price in EGP */
  priceFrom: number;
  durationDays: number;
  recurring: boolean;
  active: boolean;
  /** Project phases created when a deal for this service is won */
  phases: string[];
};

export type LineItem = { description: string; qty: number; price: number };

export type Quote = {
  id: ID;
  unitId: UnitId;
  number: string;
  leadId: ID | null;
  clientId: ID | null;
  items: LineItem[];
  /** Percent, 0-100 */
  discount: number;
  status: "draft" | "sent" | "accepted" | "rejected";
  issueDate: ISODate;
  validUntil: ISODate;
  notes: string;
};

export type Invoice = {
  id: ID;
  unitId: UnitId;
  number: string;
  clientId: ID;
  projectId: ID | null;
  items: LineItem[];
  discount: number;
  /** "draft" until sent. Paid / partial / overdue are worked out from payments and dates. */
  sent: boolean;
  issueDate: ISODate;
  dueDate: ISODate;
  notes: string;
};
export type InvoiceStatus = "draft" | "sent" | "partial" | "paid" | "overdue";

export const paymentMethods = ["bank", "instapay", "vodafone_cash", "cash"] as const;
export type PaymentMethod = (typeof paymentMethods)[number];

export type Payment = {
  id: ID;
  unitId: UnitId;
  invoiceId: ID;
  amount: number;
  method: PaymentMethod;
  date: ISODate;
  reference: string;
};

export type ImportBatch = {
  id: ID;
  unitId: UnitId;
  fileName: string;
  totalRows: number;
  imported: number;
  skipped: number;
  merged: number;
  leadIds: ID[];
  userId: ID;
  at: ISODate;
  undone: boolean;
};

export type Notification = {
  id: ID;
  unitId: UnitId;
  kind: "invoice_overdue" | "flow_failed" | "quote_opened" | "payment_received" | "lead_assigned" | "import_done";
  /** Name shown in the message: an invoice number, a flow, a company... */
  subject: string;
  amount?: number;
  href: string;
  read: boolean;
  at: ISODate;
};

export type DocTemplate = { id: ID; name: string; kind: "quote" | "contract" | "minutes" | "handover" | "other"; url: string };

export type Settings = {
  companyName: string;
  companyEmail: string;
  companyPhone: string;
  companyAddress: string;
  /** Default notes printed on new invoices (payment details) */
  invoiceNotes: string;
  /** Google Docs templates */
  templates: DocTemplate[];
  currency: "EGP";
  tags: string[];
  lostReasons: string[];
  industries: string[];
  cities: string[];
};

/** A project shown on the public website, with its text in both languages. */
export type WebsiteProjectText = { title: string; summary: string; problem: string; solution: string; outcome: string; capabilities: string[] };
export type WebsiteProject = {
  id: ID;
  /** Last part of its address: /work/<slug> */
  slug: string;
  services: string[];
  position: number;
  published: boolean;
  en: WebsiteProjectText;
  ar: WebsiteProjectText;
  updatedAt: ISODate;
};
/** Service pages of the website a project can link to. */
export const websiteServices = ["erp-systems", "crm-systems", "web-development", "mobile-apps", "workflow-automation", "system-integration", "ai-automation", "data-analytics"] as const;

/** Everything the panel shows for one business unit. */
export type Workspace = {
  units: BusinessUnit[];
  users: User[];
  leads: Lead[];
  activities: Activity[];
  clients: Client[];
  projects: Project[];
  tasks: Task[];
  services: Service[];
  quotes: Quote[];
  invoices: Invoice[];
  payments: Payment[];
  imports: ImportBatch[];
  notifications: Notification[];
  settings: Settings;
};
