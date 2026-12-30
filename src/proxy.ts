import { NextResponse, type NextRequest } from "next/server";
import { defaultLocale, isLocale, localeCookie } from "@/i18n/config";
import { decodeSession, sessionCookie } from "@/lib/auth/session";

/**
 * 1. Adds the language prefix (/en or /ar) to any URL that does not have one.
 * 2. Sends visitors without a valid session to the login page.
 */
export async function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const [, first = "", second = "", third = ""] = pathname.split("/");

  if (!isLocale(first)) {
    const saved = request.cookies.get(localeCookie)?.value ?? "";
    const locale = isLocale(saved) ? saved : defaultLocale;
    const url = request.nextUrl.clone();
    url.pathname = `/${locale}${pathname === "/" ? "" : pathname}`;
    return NextResponse.redirect(url);
  }

  if (second === "admin") {
    const session = await decodeSession(request.cookies.get(sessionCookie)?.value);
    const onLogin = third === "login";
    if (!session && !onLogin) {
      const url = request.nextUrl.clone();
      url.pathname = `/${first}/admin/login`;
      url.search = pathname === `/${first}/admin` ? "" : `?next=${encodeURIComponent(pathname + request.nextUrl.search)}`;
      return NextResponse.redirect(url);
    }
    if (session && onLogin) {
      const url = request.nextUrl.clone();
      url.pathname = `/${first}/admin`;
      url.search = "";
      return NextResponse.redirect(url);
    }
  }
}

export const config = {
  // Skip Next internals and any file with an extension (images, fonts, icons)
  matcher: ["/((?!_next|.*\\..*).*)"],
};
