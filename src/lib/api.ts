import "server-only";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { sessionCookie } from "@/lib/auth/session";

/** The Laravel backend (syncra-backend). Only the server talks to it; the browser never sees the token. */
const baseUrl = () => {
  const url = process.env.SYNCRA_API_URL;
  if (!url) throw new Error("SYNCRA_API_URL is not set. Copy .env.example to .env.local.");
  return url.replace(/\/$/, "");
};

/** The backend refused the request: invalid input (422), a conflict (409), no permission (403)... */
export class ApiError extends Error {
  constructor(readonly status: number, readonly code: string) {
    super(`API ${status}: ${code}`);
  }
}

export function request(method: string, path: string, body?: unknown, token?: string) {
  return fetch(`${baseUrl()}/api/v1${path}`, {
    method,
    cache: "no-store",
    signal: AbortSignal.timeout(30_000),
    headers: {
      Accept: "application/json",
      ...(body === undefined ? {} : { "Content-Type": "application/json" }),
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
}

/** Call the backend as the signed-in user. Sends them to the login page when the session has ended. */
export async function api<T = undefined>(method: "GET" | "POST" | "PUT" | "PATCH" | "DELETE", path: string, body?: unknown): Promise<T> {
  const token = (await cookies()).get(sessionCookie)?.value;
  if (!token) redirect("/admin/login");

  const res = await request(method, path, body, token);
  if (res.status === 401) redirect("/admin/login?expired=1");
  if (res.status === 204) return undefined as T;

  const json = await res.json().catch(() => null);
  if (!res.ok) throw new ApiError(res.status, json?.code ?? Object.keys(json?.errors ?? {})[0] ?? "error");
  return json.data as T;
}

/**
 * For forms: turns a refused input into { ok: false, error: field } so the form can show it.
 * Anything else (server down, no permission) goes to the error page.
 */
export async function attempt<T>(call: () => Promise<T>) {
  try {
    return { ok: true as const, data: await call() };
  } catch (e) {
    if (e instanceof ApiError && (e.status === 422 || e.status === 409)) return { ok: false as const, error: e.code };
    if (e instanceof ApiError && e.status === 403) return { ok: false as const, error: "forbidden" };
    throw e;
  }
}
