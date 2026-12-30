import { Suspense } from "react";
import { notFound } from "next/navigation";
import { getDictionary } from "@/i18n/dictionaries";
import { isLocale } from "@/i18n/config";
import { HeaderSlot, SidebarSlot } from "@/components/shell/slots";
import { PageSkeleton } from "@/components/ui/skeleton";
import { Toaster } from "@/components/ui/toast";

export default async function PanelLayout({ children, params }: LayoutProps<"/[lang]/admin">) {
  const { lang } = await params;
  if (!isLocale(lang)) notFound();
  const t = await getDictionary();

  // Page titles in the top header, by route (relative to /[lang]/admin). "/x/*" covers detail pages.
  const titles: Record<string, string> = {
    "": t.common.dashboard,
    "/leads": t.common.leads,
    "/leads/import": t.titles.importFromExcel,
    "/leads/*": t.common.leads,
    "/pipeline": t.common.salesPipeline,
    "/clients": t.common.clients,
    "/clients/*": t.common.clients,
    "/projects": t.common.projects,
    "/projects/*": t.common.projects,
    "/tasks": t.common.tasks,
    "/quotes": t.common.quotes,
    "/quotes/*": t.common.quotes,
    "/invoices": t.common.invoices,
    "/invoices/*": t.common.invoices,
    "/payments": t.common.payments,
    "/services": t.titles.servicesTemplates,
    "/automations": t.common.automations,
    "/reports": t.common.reportsAnalytics,
    "/settings": t.common.settings,
    "/website/consultations": t.common.consultations,
    "/website/projects": t.common.websiteProjects,
  };

  return (
    <Toaster>
      <div className="min-h-screen flex">
        <Suspense fallback={<aside className="w-[260px] shrink-0 bg-midnight-navy sticky top-0 h-dvh" />}>
          <SidebarSlot lang={lang} t={t.common} />
        </Suspense>
        <div className="flex-1 flex flex-col min-w-0">
          <Suspense fallback={<div className="h-[68px] bg-surface border-b border-border-subtle" />}>
            <HeaderSlot lang={lang} t={t.common} titles={titles} />
          </Suspense>
          <div className="sx-page flex-1 flex flex-col">
            <Suspense fallback={<PageSkeleton />}>{children}</Suspense>
          </div>
        </div>
      </div>
    </Toaster>
  );
}
