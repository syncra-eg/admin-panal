"use client";

import { createContext, useCallback, useContext, useState, type ReactNode } from "react";
import { CheckCircle2, Info, X, XCircle } from "lucide-react";

type Tone = "success" | "error" | "info";
type Toast = { id: number; text: string; tone: Tone; action?: { label: string; run: () => void } };
type Show = (text: string, tone?: Tone, action?: Toast["action"]) => void;

const Ctx = createContext<Show>(() => {});

/** Small messages in the corner after an action ("Lead saved", "Undo"). */
export function Toaster({ children }: { children: ReactNode }) {
  const [toasts, setToasts] = useState<Toast[]>([]);
  const dismiss = useCallback((id: number) => setToasts((all) => all.filter((x) => x.id !== id)), []);
  const show = useCallback<Show>(
    (text, tone = "success", action) => {
      const id = Date.now() + Math.random();
      setToasts((all) => [...all.slice(-2), { id, text, tone, action }]);
      setTimeout(() => dismiss(id), action ? 7000 : 3500);
    },
    [dismiss],
  );
  const icon = { success: CheckCircle2, error: XCircle, info: Info };
  const color = { success: "text-success", error: "text-danger", info: "text-sky-cyan" };

  return (
    <Ctx.Provider value={show}>
      {children}
      <div className="no-print fixed bottom-5 end-5 z-[70] flex flex-col gap-2 w-[360px] max-w-[calc(100vw-2.5rem)]" aria-live="polite">
        {toasts.map((x) => {
          const Icon = icon[x.tone];
          return (
            <div key={x.id} className="sx-slide-in flex items-center gap-3 px-4 py-3 rounded-md bg-midnight-navy text-on-dark shadow-2xl">
              <Icon className={`w-4 h-4 shrink-0 ${color[x.tone]}`} strokeWidth={2} aria-hidden="true" />
              <p className="flex-1 text-body-sm">{x.text}</p>
              {x.action && (
                <button
                  type="button"
                  onClick={() => {
                    x.action!.run();
                    dismiss(x.id);
                  }}
                  className="font-label text-label-lg text-sky-cyan hover:underline shrink-0"
                >
                  {x.action.label}
                </button>
              )}
              <button type="button" onClick={() => dismiss(x.id)} aria-label="Close" className="text-on-dark-muted hover:text-on-dark shrink-0">
                <X className="w-4 h-4" strokeWidth={2} aria-hidden="true" />
              </button>
            </div>
          );
        })}
      </div>
    </Ctx.Provider>
  );
}

export const useToast = () => useContext(Ctx);
