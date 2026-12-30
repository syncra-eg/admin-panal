/**
 * Runs once when the server starts. Hosts like Vercel run in UTC, so set Cairo time here:
 * "today", "this month" and overdue dates then match the ones formatted by lib/format.ts.
 */
export function register() {
  process.env.TZ = "Africa/Cairo";
}
