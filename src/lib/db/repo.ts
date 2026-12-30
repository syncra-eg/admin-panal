import { cache } from "react";
import { connection } from "next/server";
import { api } from "@/lib/api";
import type { UnitId, User, Workspace } from "./types";

type Response = Omit<Workspace, "settings"> & { settings: Omit<Workspace["settings"], "industries" | "cities">; user: User; unitId: UnitId };

/** Suggestions for the lead and client forms, on top of the ones already in use. */
const industries = ["Automotive", "Beauty", "Education", "Electronics", "Events", "Fitness", "Healthcare", "Hospitality", "Industrial", "Real estate", "Restaurants", "Retail", "Services", "Travel"];
const cities = ["Cairo", "Giza", "Alexandria", "New Cairo", "6th of October", "Mansoura", "Tanta", "Sheikh Zayed"];

/**
 * Entry point for pages: the signed-in user plus only their unit's data (the backend enforces both).
 * Fetched once per request, however many components call it. Call it inside a <Suspense> boundary.
 */
export const load = cache(async () => {
  await connection();
  const { user, unitId, ...data } = await api<Response>("GET", "/workspace");
  const workspace: Workspace = { ...data, settings: { ...data.settings, industries, cities } };
  return { user, unitId, data: workspace, now: Date.now() };
});
