import { connection } from "next/server";
import { currentUnit, requireUser } from "@/lib/auth/current";
import { readDb } from "./store";
import { scope } from "./derive";

/**
 * Entry point for pages: the signed-in user plus only their unit's data.
 * Call it inside a <Suspense> boundary (it reads cookies and the database).
 */
export async function load() {
  await connection();
  const user = await requireUser();
  const unitId = await currentUnit();
  const data = scope(await readDb(), unitId);
  return { user, unitId, data, now: Date.now() };
}
