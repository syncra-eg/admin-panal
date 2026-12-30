import type { Tone } from "@/components/ui/kit";

/** Badge colors for stored statuses. Status colors (green/amber/red) only for states. */
export const stageTone: Record<string, Tone> = {
  new: "gray", contacted: "cyan", audit: "blue", quote: "navy", negotiation: "amber", won: "green", lost: "red",
};
export const projectTone: Record<string, Tone> = { discovery: "gray", build: "blue", testing: "amber", live: "green", support: "cyan" };
export const taskTone: Record<string, Tone> = { todo: "gray", doing: "blue", review: "amber", done: "green" };
export const invoiceTone: Record<string, Tone> = { draft: "gray", sent: "blue", partial: "amber", paid: "green", overdue: "red" };
export const quoteTone: Record<string, Tone> = { draft: "gray", sent: "blue", accepted: "green", rejected: "red" };
export const priorityTone: Record<string, Tone> = { low: "gray", medium: "amber", high: "red" };
export const flowTone: Record<string, Tone> = { active: "green", paused: "gray", error: "red" };
