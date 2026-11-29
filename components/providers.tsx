"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";

type Toast = { id: number; message: string; tone: "ok" | "warn" | "error" };

type ToastContextValue = {
  toast: (message: string, tone?: Toast["tone"]) => void;
};

const ToastContext = createContext<ToastContextValue>({ toast: () => {} });

export const useToast = () => useContext(ToastContext);

export function Providers({ children }: { children: React.ReactNode }) {
  const [toasts, setToasts] = useState<Toast[]>([]);

  const toast = useCallback((message: string, tone: Toast["tone"] = "ok") => {
    const id = Date.now() + Math.random();
    setToasts((prev) => [...prev.slice(-2), { id, message, tone }]);
    window.setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 4200);
  }, []);

  const value = useMemo(() => ({ toast }), [toast]);

  useEffect(() => {
    const root = document.documentElement;
    const setInset = () => {
      const probe = getComputedStyle(root)
        .getPropertyValue("--safe-area-inset-top")
        .trim();
      if (!probe) root.style.setProperty("--safe-area-inset-top", "0px");
    };
    setInset();
  }, []);

  return (
    <ToastContext.Provider value={value}>
      {children}
      <div className="pointer-events-none fixed inset-x-0 bottom-4 z-[100] flex flex-col items-center gap-2 px-4">
        {toasts.map((t) => (
          <div
            key={t.id}
            className="animate-in glass pointer-events-auto max-w-lg rounded-2xl px-4 py-2.5 text-sm"
            style={{
              borderColor:
                t.tone === "error"
                  ? "rgba(255,120,140,.5)"
                  : t.tone === "warn"
                    ? "rgba(255,212,121,.5)"
                    : "rgba(126,242,157,.45)",
            }}
            role="status"
          >
            {t.message}
          </div>
        ))}
      </div>
    </ToastContext.Provider>
  );
}
