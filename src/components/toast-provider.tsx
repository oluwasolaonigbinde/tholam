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
          className={`fixed bottom-5 right-5 z-50 flex items-center gap-3 px-5 py-3.5 rounded-xl shadow-card-lg text-sm font-medium text-white border ${
            toast.type === "success"
              ? "bg-emerald-600 border-emerald-500/20"
              : toast.type === "error"
                ? "bg-red-600 border-red-500/20"
                : "bg-slate-800 border-slate-700/20"
          }`}
          role="alert"
        >
          {toast.type === "success" && (
            <svg className="w-4 h-4 flex-shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
            </svg>
          )}
          {toast.type === "error" && (
            <svg className="w-4 h-4 flex-shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
            </svg>
          )}
          {toast.message}
          <button onClick={hide} className="ml-1 text-white/70 hover:text-white transition-colors" aria-label="Dismiss">
            <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
            </svg>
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
