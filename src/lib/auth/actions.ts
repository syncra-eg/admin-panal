"use server";

import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { isLocale } from "@/i18n/config";
import { adminCredentials } from "./credentials";
import { encodeSession, sessionCookie } from "./session";

export type SignInState = { error: "required" | "invalid" | null; username: string };

const day = 86_400_000;

export async function signIn(_prev: SignInState, form: FormData): Promise<SignInState> {
  const username = String(form.get("username") ?? "").trim();
  const password = String(form.get("password") ?? "");
  const remember = form.get("remember") === "on";
  const lang = String(form.get("lang") ?? "en");
  const next = String(form.get("next") ?? "");

  if (!username || !password) return { error: "required", username };

  const admin = adminCredentials();
  // Small delay so wrong passwords can't be tried at full speed
  await new Promise((r) => setTimeout(r, 350));
  if (username.toLowerCase() !== admin.username.toLowerCase() || password !== admin.password) {
    return { error: "invalid", username };
  }

  const maxAge = remember ? 30 * day : day;
  const token = await encodeSession({ userId: admin.userId, username: admin.username, exp: Date.now() + maxAge });
  (await cookies()).set(sessionCookie, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    ...(remember ? { maxAge: maxAge / 1000 } : {}),
  });

  const safeLang = isLocale(lang) ? lang : "en";
  // Only allow redirects back into the admin panel
  redirect(next.startsWith(`/${safeLang}/admin`) && !next.includes("//") ? next : `/${safeLang}/admin`);
}

export async function signOut(form: FormData) {
  const lang = String(form.get("lang") ?? "en");
  (await cookies()).delete(sessionCookie);
  redirect(`/${isLocale(lang) ? lang : "en"}/admin/login`);
}
