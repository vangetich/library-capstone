"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { X } from "lucide-react";

export type ArchivalToastTone = "olive" | "ochre" | "oxblood" | "neutral";

export interface ArchivalToastInput {
  /** Short uppercase monospace header, e.g., "RETURN RECORDED" */
  title: string;
  /** Concise plain-language detail */
  message?: string;
  tone?: ArchivalToastTone;
  /** Auto-dismiss milliseconds (default 4200; set 0 to persist) */
  durationMs?: number;
}

interface ToastRecord extends ArchivalToastInput {
  id: string;
  tone: ArchivalToastTone;
}

interface ArchivalToastContextValue {
  notify: (toast: ArchivalToastInput) => string;
  dismiss: (id: string) => void;
}

const ArchivalToastContext = createContext<ArchivalToastContextValue | null>(
  null
);

const TONE_STYLES: Record<
  ArchivalToastTone,
  { bar: string; square: string; label: string }
> = {
  olive: {
    bar: "border-l-[var(--accent-olive)]",
    square: "bg-[var(--accent-olive)]",
    label: "text-[var(--ink-primary)]",
  },
  ochre: {
    bar: "border-l-[var(--accent-ochre)]",
    square: "bg-[var(--accent-ochre)]",
    label: "text-[var(--ink-primary)]",
  },
  oxblood: {
    bar: "border-l-[var(--accent-oxblood)]",
    square: "bg-[var(--accent-oxblood)]",
    label: "text-[var(--accent-oxblood)]",
  },
  neutral: {
    bar: "border-l-[var(--ink-primary)]",
    square: "bg-[var(--ink-primary)]",
    label: "text-[var(--ink-primary)]",
  },
};

export function ArchivalToastProvider({ children }: { children: ReactNode }) {
  const [toasts, setToasts] = useState<ToastRecord[]>([]);
  const timersRef = useRef<Map<string, ReturnType<typeof setTimeout>>>(
    new Map()
  );

  const dismiss = useCallback((id: string) => {
    const existing = timersRef.current.get(id);
    if (existing) {
      clearTimeout(existing);
      timersRef.current.delete(id);
    }
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const notify = useCallback(
    ({
      title,
      message,
      tone = "olive",
      durationMs = 4200,
    }: ArchivalToastInput) => {
      const id = `toast-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;

      setToasts((prev) => [...prev.slice(-3), { id, title, message, tone }]);

      if (durationMs > 0) {
        const timer = setTimeout(() => {
          dismiss(id);
        }, durationMs);
        timersRef.current.set(id, timer);
      }

      return id;
    },
    [dismiss]
  );

  useEffect(() => {
    const timers = timersRef.current;
    return () => {
      timers.forEach((timer) => clearTimeout(timer));
      timers.clear();
    };
  }, []);

  return (
    <ArchivalToastContext.Provider value={{ notify, dismiss }}>
      {children}

      {/* Fixed Bottom-Right Archival Toast Region */}
      <div
        aria-live="polite"
        aria-label="System notifications"
        className="pointer-events-none fixed right-5 bottom-5 z-50 flex w-[calc(100vw-2.5rem)] max-w-[380px] flex-col gap-2"
      >
        {toasts.map((toast) => {
          const style = TONE_STYLES[toast.tone];
          return (
            <div
              key={toast.id}
              role={toast.tone === "oxblood" ? "alert" : "status"}
              className={`archival-toast-enter pointer-events-auto flex items-start justify-between gap-3 border border-[var(--hairline-rule)] border-l-2 bg-[var(--canvas-secondary)] px-4 py-3 text-[var(--ink-primary)] ${style.bar}`}
            >
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-2">
                  <span
                    aria-hidden="true"
                    className={`h-1.5 w-1.5 shrink-0 ${style.square}`}
                  />
                  <p
                    className={`font-mono text-[10px] font-medium uppercase tracking-[0.14em] ${style.label}`}
                  >
                    {toast.title}
                  </p>
                </div>
                {toast.message && (
                  <p className="mt-1 pl-3.5 text-xs leading-relaxed text-[var(--ink-secondary)]">
                    {toast.message}
                  </p>
                )}
              </div>

              <button
                type="button"
                onClick={() => dismiss(toast.id)}
                aria-label="Dismiss notification"
                className="inline-flex h-5 w-5 shrink-0 items-center justify-center text-[var(--ink-secondary)] transition-colors hover:text-[var(--ink-primary)]"
              >
                <X className="h-3.5 w-3.5" strokeWidth={1.25} />
              </button>
            </div>
          );
        })}
      </div>
    </ArchivalToastContext.Provider>
  );
}

export function useArchivalToast(): ArchivalToastContextValue {
  const ctx = useContext(ArchivalToastContext);
  if (!ctx) {
    throw new Error(
      "useArchivalToast must be used inside <ArchivalToastProvider>."
    );
  }
  return ctx;
}
