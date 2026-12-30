"use client";

import { useParams } from "next/navigation";
import { TriangleAlert } from "lucide-react";
import ar from "@/i18n/dictionaries/ar.json";
import en from "@/i18n/dictionaries/en.json";
import { Button, Empty } from "@/components/ui/kit";

/** Shown when the backend can't be reached or refuses an action. */
export default function PanelError({ retry }: { error: Error; retry: () => void }) {
  const t = (useParams().lang === "ar" ? ar : en).err;
  return (
    <main className="p-6">
      <Empty icon={<TriangleAlert className="w-5 h-5" />} title={t.title} text={t.text} action={<Button onClick={() => retry()}>{t.retry}</Button>} />
    </main>
  );
}
