"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";

/** A button that opens a small floating panel. Closes on outside click and Escape. */
export function Popover({
  trigger, children, align = "end", side = "bottom", className = "", panelClassName = "", onOpen,
}: {
  trigger: (open: boolean) => ReactNode;
  children: (close: () => void) => ReactNode;
  align?: "start" | "end";
  side?: "top" | "bottom";
  className?: string;
  panelClassName?: string;
  onOpen?: () => void;
}) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const onDown = (e: MouseEvent) => !ref.current?.contains(e.target as Node) && setOpen(false);
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    document.addEventListener("mousedown", onDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  return (
    <div ref={ref} className={`relative ${className}`}>
      <div
        onClick={() => {
          setOpen((v) => !v);
          if (!open) onOpen?.();
        }}
      >
        {trigger(open)}
      </div>
      {open && (
        <div
          className={`absolute z-50 ${side === "bottom" ? "top-full mt-2" : "bottom-full mb-2"} ${align === "end" ? "end-0" : "start-0"} bg-surface border border-border-subtle rounded-md shadow-xl sx-pop ${panelClassName}`}
        >
          {children(() => setOpen(false))}
        </div>
      )}
    </div>
  );
}
