"use client";

import { useEffect, useState } from "react";

/** Counts a KPI up from 0 on first render. Keeps the final formatting ("1,420", "11%"). */
export function CountUp({ value, duration = 900 }: { value: string; duration?: number }) {
  const [text, setText] = useState(value);

  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const pct = value.endsWith("%");
    const target = parseFloat(value.replace(/[,%]/g, ""));
    const decimals = (value.replace("%", "").split(".")[1] ?? "").length;
    if (!Number.isFinite(target)) return;
    let frame = 0;
    const start = performance.now();
    const step = (now: number) => {
      const k = Math.min(1, (now - start) / duration);
      const eased = 1 - (1 - k) ** 3;
      setText(
        k < 1
          ? (target * eased).toLocaleString("en-US", { minimumFractionDigits: decimals, maximumFractionDigits: decimals }) + (pct ? "%" : "")
          : value,
      );
      if (k < 1) frame = requestAnimationFrame(step);
    };
    frame = requestAnimationFrame(step);
    return () => cancelAnimationFrame(frame);
  }, [value, duration]);

  return <>{text}</>;
}
