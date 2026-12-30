import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { readDb } from "@/lib/db/store";
import type { UnitId, User } from "@/lib/db/types";
import { decodeSession, sessionCookie } from "./session";

/** The signed-in user. Redirects to the login page when there is no valid session. */
export async function requireUser(): Promise<User> {
  const session = await decodeSession((await cookies()).get(sessionCookie)?.value);
  if (!session) redirect("/admin/login");
  const db = await readDb();
  const user = db.users.find((u) => u.id === session.userId);
  if (!user) redirect("/admin/login");
  return user;
}

/**
 * The business unit the user is working in. Only "solutions" is live now;
 * later this comes from the unit switcher (cookie) and is checked against user.unitIds.
 */
export async function currentUnit(): Promise<UnitId> {
  return "solutions";
}
