import { currentUnit, requireUser } from "@/lib/auth/current";

/** Every server action starts here: checks the session and returns the user's unit. */
export async function guard() {
  const user = await requireUser();
  const unitId = await currentUnit();
  return { user, unitId };
}
