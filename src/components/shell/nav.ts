import type { Dictionary } from "@/i18n/dictionaries";
import type { Role } from "@/lib/db/types";
import {
  BarChart3, Building2, CheckSquare, FileText, FolderKanban, Kanban, LayoutDashboard,
  Globe, Inbox, Layers, Receipt, Users, Wallet, Workflow, type LucideIcon,
} from "lucide-react";

type Key = keyof Dictionary["common"];
export type NavItem = { href: string; label: Key; icon: LucideIcon; roles?: Role[] };
export type NavGroup = { label?: Key; items: NavItem[] };

const sales: Role[] = ["admin", "sales"];

/** Sidebar navigation. href is relative to /[lang]/admin. Items with roles are hidden from everyone else (the backend refuses them too). */
export const nav: NavGroup[] = [
  { label: "home", items: [{ href: "", label: "dashboard", icon: LayoutDashboard }] },
  {
    label: "sales",
    items: [
      { href: "/leads", label: "leads", icon: Users, roles: sales },
      { href: "/pipeline", label: "salesPipeline", icon: Kanban, roles: sales },
      { href: "/clients", label: "clients", icon: Building2 },
      { href: "/quotes", label: "quotes", icon: FileText, roles: sales },
    ],
  },
  {
    label: "website",
    items: [
      { href: "/website/consultations", label: "consultations", icon: Inbox, roles: sales },
      { href: "/website/projects", label: "websiteProjects", icon: Globe, roles: ["admin"] },
    ],
  },
  {
    label: "delivery",
    items: [
      { href: "/projects", label: "projects", icon: FolderKanban },
      { href: "/tasks", label: "tasks", icon: CheckSquare },
      { href: "/automations", label: "automations", icon: Workflow },
      { href: "/services", label: "servicesNav", icon: Layers, roles: sales },
    ],
  },
  {
    label: "finance",
    items: [
      { href: "/invoices", label: "invoices", icon: Receipt, roles: sales },
      { href: "/payments", label: "payments", icon: Wallet, roles: sales },
    ],
  },
  { items: [{ href: "/reports", label: "reportsAnalytics", icon: BarChart3, roles: sales }] },
];
