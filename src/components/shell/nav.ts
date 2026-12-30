import type { Dictionary } from "@/i18n/dictionaries";
import {
  BarChart3, Building2, CheckSquare, FileText, FolderKanban, Kanban, LayoutDashboard,
  Layers, Receipt, Users, Wallet, Workflow, type LucideIcon,
} from "lucide-react";

type Key = keyof Dictionary["common"];
export type NavItem = { href: string; label: Key; icon: LucideIcon };
export type NavGroup = { label?: Key; items: NavItem[] };

/** Sidebar navigation. href is relative to /[lang]/admin. */
export const nav: NavGroup[] = [
  { label: "home", items: [{ href: "", label: "dashboard", icon: LayoutDashboard }] },
  {
    label: "sales",
    items: [
      { href: "/leads", label: "leads", icon: Users },
      { href: "/pipeline", label: "salesPipeline", icon: Kanban },
      { href: "/clients", label: "clients", icon: Building2 },
      { href: "/quotes", label: "quotes", icon: FileText },
    ],
  },
  {
    label: "delivery",
    items: [
      { href: "/projects", label: "projects", icon: FolderKanban },
      { href: "/tasks", label: "tasks", icon: CheckSquare },
      { href: "/automations", label: "automations", icon: Workflow },
      { href: "/services", label: "servicesNav", icon: Layers },
    ],
  },
  {
    label: "finance",
    items: [
      { href: "/invoices", label: "invoices", icon: Receipt },
      { href: "/payments", label: "payments", icon: Wallet },
    ],
  },
  { items: [{ href: "/reports", label: "reportsAnalytics", icon: BarChart3 }] },
];
