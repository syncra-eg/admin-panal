"use client";

import { useEffect, useRef, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { X } from "lucide-react";

/** Centered modal, or a side drawer with side="end". Escape and the backdrop close it. */
export function Dialog({
  open, onClose, title, children, footer, size = "md", side, closeLabel = "Close",
}: {
  open: boolean;
  onClose: () => void;
  title: ReactNode;
  children: ReactNode;
  footer?: ReactNode;
  size?: "sm" | "md" | "lg" | "xl";
  side?: "end";
  closeLabel?: string;
}) {
  const panel = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    document.addEventListener("keydown", onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    // Focus the first field
    requestAnimationFrame(() => panel.current?.querySelector<HTMLElement>("input:not([type=hidden]), select, textarea, button[data-autofocus]")?.focus());
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = prev;
    };
  }, [open, onClose]);

  if (!open || typeof document === "undefined") return null;
  const width = { sm: "max-w-sm", md: "max-w-lg", lg: "max-w-2xl", xl: "max-w-4xl" }[size];

  return createPortal(
    <div className={`fixed inset-0 z-[60] flex ${side ? "justify-end" : "items-center justify-center p-4"}`}>
      <div className="absolute inset-0 bg-midnight-navy/40 sx-fade" onClick={onClose} />
      <div
        ref={panel}
        role="dialog"
        aria-modal="true"
        className={`relative w-full ${width} bg-surface shadow-2xl flex flex-col ${
          side ? "h-full sx-slide-in" : "rounded-md max-h-[calc(100vh-2rem)] sx-pop"
        }`}
      >
        <div className="flex items-center justify-between gap-4 px-6 py-4 border-b border-border-subtle">
          <h2 className="font-headline text-title-md text-midnight-navy">{title}</h2>
          <button type="button" onClick={onClose} aria-label={closeLabel} className="w-8 h-8 rounded flex items-center justify-center text-slate-gray hover:bg-surface-subtle">
            <X className="w-4 h-4" strokeWidth={2} aria-hidden="true" />
          </button>
        </div>
        <div className="flex-1 overflow-y-auto px-6 py-5">{children}</div>
        {footer && <div className="flex items-center justify-end gap-2 px-6 py-4 border-t border-border-subtle">{footer}</div>}
      </div>
    </div>,
    document.body,
  );
}
