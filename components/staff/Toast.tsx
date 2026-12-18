"use client";

import { createContext, useCallback, useContext, useRef, useState } from "react";
import { Portal } from "@/components/Portal";

type Tone = "ok" | "error";
type Toast = { id: number; text: string; tone: Tone; closing?: boolean };
const Ctx = createContext<(text: string, tone?: Tone) => void>(() => {});

/** Staff toasts: they drop in from the top edge and leave the same way after 3.2 s. */
export function ToastProvider({ children }: { children: React.ReactNode }) {
  const [toasts, setToasts] = useState<Toast[]>([]);
  const next = useRef(1);
  const show = useCallback((text: string, tone: Tone = "ok") => {
    const id = next.current++;
    setToasts((t) => [...t.slice(-2), { id, text, tone }]);
    setTimeout(() => setToasts((t) => t.map((x) => (x.id === id ? { ...x, closing: true } : x))), 3200);
    setTimeout(() => setToasts((t) => t.filter((x) => x.id !== id)), 3450);
  }, []);
  return (
    <Ctx.Provider value={show}>
      {children}
      <Portal>
      <div aria-live="polite" className="pointer-events-none fixed inset-x-0 top-3 z-[90] flex flex-col items-center gap-2 px-4">
        {toasts.map((t) => (
          <p key={t.id} data-closing={t.closing || undefined} role={t.tone === "error" ? "alert" : "status"}
            className={`toast pointer-events-auto max-w-md rounded-full px-5 py-3 text-sm font-semibold shadow-lg ${t.tone === "error" ? "bg-alert text-mist" : "bg-ink text-mist"}`}>
            {t.text}
          </p>
        ))}
      </div>
      </Portal>
    </Ctx.Provider>
  );
}

export const useToast = () => useContext(Ctx);
