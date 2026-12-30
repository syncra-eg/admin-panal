"use server";

import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { isLocale } from "@/i18n/config";
import { request } from "@/lib/api";
import { sessionCookie } from "./session";

export type SignInState = { error: "required" | "invalid" | "tooMany" | "unavailable" | null; email: string };

export async function signIn(_prev: SignInState, form: FormData): Promise<SignInState> {
  const email = String(form.get("email") ?? "").trim();
  const password = String(form.get("password") ?? "");
  const remember = form.get("remember") === "on";
  const lang = String(form.get("lang") ?? "en");
  const next = String(form.get("next") ?? "");

  if (!email || !password) return { error: "required", email };

  const res = await request("POST", "/auth/login", { email, password, remember }).catch(() => null);
  if (res?.status === 401 || res?.status === 422) return { error: "invalid", email };
  if (res?.status === 429) return { error: "tooMany", email };
  if (!res?.ok) return { error: "unavailable", email };

  const { data } = (await res.json()) as { data: { token: string; expiresAt: string } };
  (await cookies()).set(sessionCookie, data.token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    ...(remember ? { expires: new Date(data.expiresAt) } : {}),
  });

  const safeLang = isLocale(lang) ? lang : "en";
  // Only allow redirects back into the admin panel
  redirect(next.startsWith(`/${safeLang}/admin`) && !next.includes("//") ? next : `/${safeLang}/admin`);
}

export async function signOut(form: FormData) {
  const lang = String(form.get("lang") ?? "en");
  const jar = await cookies();
  // Signing out must work even when the backend is down
  await request("POST", "/auth/logout", undefined, jar.get(sessionCookie)?.value).catch(() => null);
  jar.delete(sessionCookie);
  redirect(`/${isLocale(lang) ? lang : "en"}/admin/login`);
}
