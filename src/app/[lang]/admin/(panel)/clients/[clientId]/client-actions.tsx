"use client";

import { useState } from "react";
import { Pencil } from "lucide-react";
import type { Dictionary } from "@/i18n/dictionaries";
import type { Client } from "@/lib/db/types";
import { Button } from "@/components/ui/kit";
import { ClientFormDialog } from "@/components/forms/client-form";

export function ClientActions({ client, t }: { lang: string; client: Client; t: { cl: Dictionary["cl"]; enums: Dictionary["enums"] } }) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <Button variant="secondary" onClick={() => setOpen(true)}><Pencil className="w-4 h-4 text-slate-gray" strokeWidth={2} />{t.cl.edit}</Button>
      <ClientFormDialog open={open} onClose={() => setOpen(false)} client={client} t={t} />
    </>
  );
}
