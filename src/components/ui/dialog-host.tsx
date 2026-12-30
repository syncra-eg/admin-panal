"use client";

import { useEffect, useState, type ReactNode } from "react";

/**
 * Shows server-rendered dialog content when any element with data-dialog-open="<id>" is clicked.
 * Elements with data-dialog-close (or a click on the backdrop, or Escape) close it.
 */
export function DialogHost({ id, children }: { id: string; children: ReactNode }) {
  const [open, setOpen] = useState(false);

  useEffect(() => {
    const onClick = (e: MouseEvent) => {
      const target = e.target as HTMLElement;
      if (target.closest(`[data-dialog-open="${id}"]`)) setOpen(true);
      else if (target.closest("[data-dialog-close]") || target.matches("[data-dialog-backdrop]")) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    document.addEventListener("click", onClick);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("click", onClick);
      document.removeEventListener("keydown", onKey);
    };
  }, [id]);

  return open ? <>{children}</> : null;
}
