/**
 * Signed session cookie, shared by the proxy (route guard) and server actions.
 * Front-end phase only: the backend replaces this with real users from MySQL.
 */
export const sessionCookie = "syncra-session";

export type Session = { userId: string; username: string; exp: number };

const secret = () => process.env.AUTH_SECRET || "syncra-dev-secret-change-me";
const enc = new TextEncoder();

const b64url = (bytes: Uint8Array) =>
  btoa(String.fromCharCode(...bytes)).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
const fromB64url = (s: string) => Uint8Array.from(atob(s.replace(/-/g, "+").replace(/_/g, "/")), (c) => c.charCodeAt(0));

async function sign(data: string) {
  const key = await crypto.subtle.importKey("raw", enc.encode(secret()), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  return b64url(new Uint8Array(await crypto.subtle.sign("HMAC", key, enc.encode(data))));
}

export async function encodeSession(session: Session) {
  const body = b64url(enc.encode(JSON.stringify(session)));
  return `${body}.${await sign(body)}`;
}

export async function decodeSession(token: string | undefined): Promise<Session | null> {
  if (!token) return null;
  const [body, sig] = token.split(".");
  if (!body || !sig || (await sign(body)) !== sig) return null;
  try {
    const session = JSON.parse(new TextDecoder().decode(fromB64url(body))) as Session;
    return session.exp > Date.now() ? session : null;
  } catch {
    return null;
  }
}
