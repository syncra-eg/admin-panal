import { Suspense } from "react";
import { getDictionary } from "@/i18n/dictionaries";
import { LangSwitch } from "@/components/shell/lang-switch";
import Image from "next/image";
import { LoginForm } from "./login-form";

export default async function LoginPage({ params }: PageProps<"/[lang]/admin/login">) {
  const { lang } = await params;

  // The demo login hint is shown only while developing
  const demo = process.env.NODE_ENV !== "production";
  const t = await getDictionary();

  return (
    <>
    <div className="min-h-screen grid grid-cols-1 lg:grid-cols-2">
      {/* Brand panel with the data-flow graphic */}
      <aside className="hidden lg:flex bg-midnight-navy text-on-dark p-12 flex-col justify-between relative overflow-hidden">
        {/* Top Brand Logo */}
        <div className="flex items-center justify-between z-10">
          <Image src="/brand/logo-horizontal-white.svg" alt="Syncra" width={161} height={40} className="h-10 w-auto select-none" priority unoptimized />
          <span className="font-label text-label-sm text-on-dark shrink-0">{t.login.internalAdminPortal}</span>
        </div>
        {/* Center Data Flow Graphic (No Gradients: Solid lines & nodes in Electric Blue, Sky Cyan, Royal Violet) */}
        <div className="my-12 flex flex-col items-center justify-center z-10">
          <div className="w-full max-w-md bg-midnight-navy-hover border border-slate-gray/30 rounded-md p-6">
            <svg aria-label={t.login.syncraDataFlow} className="w-full h-auto sx-flow" fill="none" viewBox="0 0 400 220">
              {/* Connecting Curves */}
              <path d="M40 55 C 120 55, 130 110, 200 110" stroke="#087BFF" strokeLinecap="round" strokeWidth={2.5} />
              <path d="M40 165 C 120 165, 130 110, 200 110" stroke="#13B8F6" strokeLinecap="round" strokeWidth={2.5} />
              <path d="M200 110 C 270 110, 280 55, 360 55" stroke="#6938E8" strokeLinecap="round" strokeWidth={2.5} />
              <path d="M200 110 C 270 110, 280 165, 360 165" stroke="#087BFF" strokeLinecap="round" strokeWidth={2.5} />
              <path d="M40 110 L 360 110" stroke="#3B446F" strokeDasharray="4 4" strokeWidth={1.5} />
              {/* Input Nodes */}
              <circle cx="40" cy="55" fill="#101A43" r="10" stroke="#087BFF" strokeWidth={3} />
              <circle cx="40" cy="110" fill="#101A43" r="8" stroke="#13B8F6" strokeWidth={3} />
              <circle cx="40" cy="165" fill="#101A43" r="10" stroke="#13B8F6" strokeWidth={3} />
              {/* Central Syncra Core Node */}
              <circle cx="200" cy="110" fill="#087BFF" r="24" />
              <circle cx="200" cy="110" fill="#FFFFFF" r="10" />
              {/* Output Nodes */}
              <circle cx="360" cy="55" fill="#6938E8" r="12" />
              <circle cx="360" cy="55" fill="#FFFFFF" r="4" />
              <circle cx="360" cy="110" fill="#13B8F6" r="9" />
              <circle cx="360" cy="165" fill="#087BFF" r="12" />
              <circle cx="360" cy="165" fill="#FFFFFF" r="4" />
              <circle className="sx-dot" fill="#087BFF" r="4">
                <animateMotion begin="0.0s" dur="2.60s" path="M40 55 C 120 55, 130 110, 200 110" repeatCount="indefinite" />
              </circle>
              <circle className="sx-dot" fill="#13B8F6" r="4">
                <animateMotion begin="0.4s" dur="2.95s" path="M40 165 C 120 165, 130 110, 200 110" repeatCount="indefinite" />
              </circle>
              <circle className="sx-dot" fill="#6938E8" r="4">
                <animateMotion begin="0.8s" dur="3.30s" path="M200 110 C 270 110, 280 55, 360 55" repeatCount="indefinite" />
              </circle>
              <circle className="sx-dot" fill="#087BFF" r="4">
                <animateMotion begin="1.2s" dur="3.65s" path="M200 110 C 270 110, 280 165, 360 165" repeatCount="indefinite" />
              </circle>
            </svg>
            <div className="mt-4 pt-4 border-t border-slate-gray/30 flex items-center justify-between text-label-sm text-on-dark-muted">
              <span>{t.login.clientsSales}</span>
              <span className="text-sky-cyan">{t.login.smartAutomation}</span>
              <span>{t.login.projectsBilling}</span>
            </div>
          </div>
        </div>
        {/* Bottom Copy */}
        <div className="z-10">
          <h2 className="font-headline text-title-lg text-on-dark mb-2">{t.login.oneCommandCenterForSyncra}</h2>
          <p className="font-body text-body-sm text-on-dark-muted max-w-md">{t.login.trackLeadsTheSalesPipeline}</p>
        </div>
      </aside>
      {/* Login form */}
      <main className="bg-surface p-8 lg:p-12 flex flex-col justify-center items-center relative">
        <div className="absolute top-6 end-6"><LangSwitch lang={lang} /></div>
        <div className="w-full max-w-md flex flex-col gap-6">
          <div>
            <h1 className="font-headline text-headline-lg text-midnight-navy mb-2">{t.login.signInToTheAdmin}</h1>
            <p className="font-body text-body-md text-slate-gray">{t.login.enterYourCompanyAccountDetails}</p>
          </div>
          <Suspense>
            <LoginForm lang={lang} t={t.login} demo={demo} />
          </Suspense>
        </div>
      </main>
    </div>
    </>
  );
}
