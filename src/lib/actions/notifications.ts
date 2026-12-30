"use server";

import { refresh } from "next/cache";
import { mutate } from "@/lib/db/store";
import { guard } from "./guard";

export async function markNotificationsRead() {
  const { unitId } = await guard();
  await mutate((db) => {
    db.notifications.forEach((n) => {
      if (n.unitId === unitId) n.read = true;
    });
  });
  refresh();
}
