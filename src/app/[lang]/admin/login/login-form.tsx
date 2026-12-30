"use client";

import { useActionState, useState } from "react";
import { useSearchParams } from "next/navigation";
import { AlertCircle, Eye, EyeOff, Loader2 } from "lucide-react";
import type { Dictionary } from "@/i18n/dictionaries";
import { signIn, type SignInState } from "@/lib/auth/actions";

type Props = { lang: string; t: Dictionary["login"]; demo: boolean };

const input =
  "w-full px-3.5 py-2.5 rounded border bg-surface text-midnight-navy font-mono text-body-sm text-left focus:outline-none focus:ring-2 focus:ring-electric-blue focus:border-electric-blue";

export function LoginForm({ lang, t, demo }: Props) {
  const next = useSearchParams().get("next") ?? "";
  const [state, action, pending] = useActionState<SignInState, FormData>(signIn, { error: null, username: "" });
  const [show, setShow] = useState(false);
  const invalid = state.error === "invalid";

  return (
    <form action={action} className="flex flex-col gap-4" noValidate>
      <input type="hidden" name="lang" value={lang} />
      <input type="hidden" name="next" value={next} />

      {state.error && (
        <div role="alert" className="flex items-start gap-2 px-3 py-2.5 rounded bg-danger-container text-danger-text text-body-sm">
          <AlertCircle className="w-4 h-4 mt-0.5 shrink-0" strokeWidth={2} aria-hidden="true" />
          <span>{state.error === "required" ? t.enterBoth : t.wrongCredentials}</span>
        </div>
      )}

      <div className="flex flex-col gap-1.5">
        <label className="font-label text-label-lg text-midnight-navy" htmlFor="username">{t.username}</label>
        <input
          id="username" name="username" dir="ltr" autoComplete="username" autoFocus required
          defaultValue={state.username}
          aria-invalid={invalid || undefined}
          className={`${input} ${invalid ? "border-danger" : "border-border-subtle"}`}
        />
      </div>

      <div className="flex flex-col gap-1.5">
        <label className="font-label text-label-lg text-midnight-navy" htmlFor="password">{t.password}</label>
        <div className="relative" dir="ltr">
          <input
            id="password" name="password" type={show ? "text" : "password"} autoComplete="current-password" required
            aria-invalid={invalid || undefined}
            className={`${input} pr-11 ${invalid ? "border-danger" : "border-border-subtle"}`}
          />
          <button
            type="button" onClick={() => setShow((v) => !v)}
            aria-label={show ? t.hidePassword : t.showPassword} title={show ? t.hidePassword : t.showPassword}
            className="absolute right-2 top-1/2 -translate-y-1/2 w-8 h-8 rounded flex items-center justify-center text-slate-gray hover:bg-surface-subtle"
          >
            {show ? <EyeOff className="w-4 h-4" strokeWidth={2} aria-hidden="true" /> : <Eye className="w-4 h-4" strokeWidth={2} aria-hidden="true" />}
          </button>
        </div>
      </div>

      <label className="inline-flex items-center gap-2 cursor-pointer w-fit">
        <input name="remember" defaultChecked className="rounded border-border-strong text-primary focus:ring-electric-blue" type="checkbox" />
        <span className="font-body text-body-sm text-slate-gray">{t.rememberMe}</span>
      </label>

      <button
        type="submit" disabled={pending}
        className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded bg-primary hover:bg-electric-blue-hover disabled:opacity-70 text-on-primary font-label text-label-lg transition-colors duration-[120ms]"
      >
        {pending && <Loader2 className="w-4 h-4 animate-spin" strokeWidth={2} aria-hidden="true" />}
        <span>{pending ? t.signingIn : t.signIn}</span>
      </button>
      {demo && (
        <p className="text-center text-label-sm text-slate-gray">
          {t.demoAccount}: <span className="font-mono text-midnight-navy" dir="ltr">admin / admin</span>
        </p>
      )}
    </form>
  );
}
