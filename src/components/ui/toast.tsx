"use client";

import { useEffect, useState } from "react";

export type ToastType = "success" | "error" | "info";

export function useToast() {
  const [toast, setToast] = useState<{ message: string; type: ToastType } | null>(null);

  const show = (message: string, type: ToastType = "info") => {
    setToast({ message, type });
  };

  const success = (message: string) => show(message, "success");
  const error = (message: string) => show(message, "error");

  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), 3000);
    return () => clearTimeout(t);
  }, [toast]);

  return { toast, show, success, error };
}

export function Toast({
  message,
  type,
  onHide,
}: {
  message: string;
  type: ToastType;
  onHide: () => void;
}) {
  const bg =
    type === "success"
      ? "bg-emerald-600"
      : type === "error"
        ? "bg-red-600"
        : "bg-slate-700";

  return (
    <div
      className={`fixed bottom-4 right-4 z-50 px-4 py-3 rounded-lg shadow-lg text-white ${bg} animate-in fade-in slide-in-from-bottom-2`}
      role="alert"
    >
      {message}
      <button
        onClick={onHide}
        className="ml-2 text-white/80 hover:text-white"
        aria-label="Dismiss"
      >
        ×
      </button>
    </div>
  );
}
