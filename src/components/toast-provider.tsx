"use client";

import { createContext, useContext, useState, useCallback, useEffect } from "react";

type ToastType = "success" | "error" | "info";

type ToastState = { message: string; type: ToastType } | null;

const ToastContext = createContext<{
  toast: ToastState;
  success: (m: string) => void;
  error: (m: string) => void;
  info: (m: string) => void;
  hide: () => void;
} | null>(null);

export function ToastProvider({ children }: { children: React.ReactNode }) {
  const [toast, setToast] = useState<ToastState>(null);

  const success = useCallback((m: string) => setToast({ message: m, type: "success" }), []);
  const error = useCallback((m: string) => setToast({ message: m, type: "error" }), []);
  const info = useCallback((m: string) => setToast({ message: m, type: "info" }), []);
  const hide = useCallback(() => setToast(null), []);

  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(hide, 3000);
    return () => clearTimeout(t);
  }, [toast, hide]);

  return (
    <ToastContext.Provider value={{ toast, success, error, info, hide }}>
      {children}
      {toast && (
        <div
          className={`fixed bottom-4 right-4 z-50 px-4 py-3 rounded-lg shadow-lg text-white ${
            toast.type === "success"
              ? "bg-emerald-600"
              : toast.type === "error"
                ? "bg-red-600"
                : "bg-slate-700"
          }`}
          role="alert"
        >
          {toast.message}
          <button onClick={hide} className="ml-2 text-white/80 hover:text-white" aria-label="Dismiss">
            ×
          </button>
        </div>
      )}
    </ToastContext.Provider>
  );
}

export function useToastContext() {
  const ctx = useContext(ToastContext);
  if (!ctx) return { toast: null, success: () => {}, error: () => {}, info: () => {}, hide: () => {} };
  return ctx;
}
