"use server";

import { refresh } from "next/cache";
import { api } from "@/lib/api";

export async function markNotificationsRead() {
  await api("POST", "/notifications/read");
  refresh();
}
