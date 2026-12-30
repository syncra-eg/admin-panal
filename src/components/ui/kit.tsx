import type { ButtonHTMLAttributes, InputHTMLAttributes, ReactNode, SelectHTMLAttributes, TextareaHTMLAttributes } from "react";
import { Loader2 } from "lucide-react";

/** Shared building blocks so every screen looks the same. */

const variants = {
  primary: "bg-primary hover:bg-electric-blue-hover text-on-primary",
  secondary: "bg-surface hover:bg-surface-subtle text-midnight-navy border border-border-subtle",
  ghost: "text-slate-gray hover:bg-surface-subtle hover:text-midnight-navy",
  danger: "bg-danger hover:bg-danger-text text-on-dark",
  "danger-ghost": "text-danger-text hover:bg-danger-container",
};

export function Button({
  variant = "primary", size = "md", loading, children, className = "", ...rest
}: ButtonHTMLAttributes<HTMLButtonElement> & { variant?: keyof typeof variants; size?: "sm" | "md"; loading?: boolean }) {
  const pad = size === "sm" ? "px-2.5 py-1.5 text-label-sm" : "px-4 py-2 text-label-lg";
  return (
    <button
      type="button"
      {...rest}
      disabled={rest.disabled || loading}
      className={`inline-flex items-center justify-center gap-2 rounded font-label transition-colors duration-[120ms] disabled:opacity-60 disabled:pointer-events-none ${pad} ${variants[variant]} ${className}`}
    >
      {loading && <Loader2 className="w-4 h-4 animate-spin" strokeWidth={2} aria-hidden="true" />}
      {children}
    </button>
  );
}

const tones = {
  gray: "bg-surface-subtle text-slate-gray",
  blue: "bg-electric-blue-container text-electric-blue-text",
  cyan: "bg-sky-cyan-container text-[#0a7ca8]",
  violet: "bg-royal-violet-container text-royal-violet",
  green: "bg-success-container text-success-text",
  amber: "bg-warning-container text-warning-text",
  red: "bg-danger-container text-danger-text",
  navy: "bg-midnight-navy text-on-dark",
};
export type Tone = keyof typeof tones;

export function Badge({ tone = "gray", children, className = "" }: { tone?: Tone; children: ReactNode; className?: string }) {
  return <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full font-label text-label-sm whitespace-nowrap ${tones[tone]} ${className}`}>{children}</span>;
}

export function Card({ title, action, children, className = "", bodyClassName = "" }: { title?: ReactNode; action?: ReactNode; children: ReactNode; className?: string; bodyClassName?: string }) {
  return (
    <section className={`bg-surface border border-border-subtle rounded-md ${className}`}>
      {(title || action) && (
        <div className="flex items-center justify-between gap-3 px-5 pt-4">
          {title && <h3 className="font-headline text-title-md text-midnight-navy">{title}</h3>}
          {action}
        </div>
      )}
      <div className={`p-5 ${title || action ? "pt-3" : ""} ${bodyClassName}`}>{children}</div>
    </section>
  );
}

export function Field({ label, error, hint, children, className = "" }: { label: string; error?: string; hint?: string; children: ReactNode; className?: string }) {
  return (
    <label className={`flex flex-col gap-1.5 ${className}`}>
      <span className="font-label text-label-lg text-midnight-navy">{label}</span>
      {children}
      {error ? <span className="text-label-sm text-danger-text">{error}</span> : hint ? <span className="text-label-sm text-slate-gray">{hint}</span> : null}
    </label>
  );
}

export const inputClass =
  "w-full px-3 py-2 rounded border border-border-subtle bg-surface text-body-sm text-midnight-navy placeholder:text-slate-gray focus:outline-none focus:ring-2 focus:ring-electric-blue focus:border-electric-blue aria-[invalid=true]:border-danger";

export const Input = ({ className = "", ...rest }: InputHTMLAttributes<HTMLInputElement>) => <input {...rest} className={`${inputClass} ${className}`} />;
export const Select = ({ className = "", ...rest }: SelectHTMLAttributes<HTMLSelectElement>) => <select {...rest} className={`${inputClass} pe-8 ${className}`} />;
export const Textarea = ({ className = "", ...rest }: TextareaHTMLAttributes<HTMLTextAreaElement>) => <textarea {...rest} className={`${inputClass} ${className}`} />;

export function Avatar({ initials, className = "" }: { initials: string; className?: string }) {
  return (
    <span className={`w-7 h-7 rounded-full bg-midnight-navy text-on-dark font-label text-[10px] inline-flex items-center justify-center shrink-0 ${className}`}>{initials}</span>
  );
}

export function Empty({ icon, title, text, action }: { icon?: ReactNode; title: string; text?: string; action?: ReactNode }) {
  return (
    <div className="flex flex-col items-center justify-center text-center gap-2 py-12 px-6">
      {icon && <div className="w-12 h-12 rounded-full bg-surface-subtle text-slate-gray flex items-center justify-center mb-1">{icon}</div>}
      <p className="font-headline text-title-md text-midnight-navy">{title}</p>
      {text && <p className="text-body-sm text-slate-gray max-w-sm">{text}</p>}
      {action && <div className="mt-2">{action}</div>}
    </div>
  );
}

/** Thin progress bar */
export function Progress({ value, tone = "blue" }: { value: number; tone?: "blue" | "green" | "amber" | "red" }) {
  const color = { blue: "bg-electric-blue", green: "bg-success", amber: "bg-warning", red: "bg-danger" }[tone];
  return (
    <div className="h-1.5 rounded-full bg-surface-subtle overflow-hidden">
      <div className={`h-full rounded-full ${color} sx-grow`} style={{ width: `${Math.max(0, Math.min(100, value))}%` }} />
    </div>
  );
}
