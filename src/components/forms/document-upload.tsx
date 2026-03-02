"use client";

import { useState, useRef } from "react";
import { useToastContext } from "@/components/toast-provider";

const ALLOWED_TYPES = ["application/pdf", "image/jpeg", "image/png"];
const MAX_SIZE = 5 * 1024 * 1024; // 5MB

export function DocumentUpload({
  entity,
  entityId,
  currentPath,
  onUploaded,
}: {
  entity: "customers" | "guarantors";
  entityId: string;
  currentPath?: string | null;
  onUploaded: (path: string) => void;
}) {
  const { success, error } = useToastContext();
  const [uploading, setUploading] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  async function handleChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;

    if (file.size > MAX_SIZE) {
      error("File too large. Max 5MB.");
      return;
    }
    if (!ALLOWED_TYPES.includes(file.type)) {
      error("Invalid file type. Use PDF, JPG, or PNG.");
      return;
    }

    setUploading(true);
    const formData = new FormData();
    formData.set("file", file);
    formData.set("entity", entity);
    formData.set("entityId", entityId);

    try {
      const res = await fetch("/api/upload", {
        method: "POST",
        body: formData,
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(data.error || "Upload failed");
      }
      onUploaded(data.path);
      success("Document uploaded");
    } catch (err) {
      error(err instanceof Error ? err.message : "Upload failed");
    } finally {
      setUploading(false);
      e.target.value = "";
    }
  }

  return (
    <div className="space-y-2">
      <label className="block text-sm font-medium text-slate-700 dark:text-slate-300">
        Document
      </label>
      {currentPath ? (
        <div className="flex items-center gap-2">
          <a
            href={`/api/uploads/${currentPath}`}
            target="_blank"
            rel="noopener noreferrer"
            className="text-sm text-emerald-600 dark:text-emerald-400 hover:underline"
          >
            View document
          </a>
          <span className="text-slate-400">|</span>
          <button
            type="button"
            onClick={() => inputRef.current?.click()}
            disabled={uploading}
            className="text-sm text-slate-600 dark:text-slate-400 hover:underline"
          >
            {uploading ? "Uploading..." : "Replace"}
          </button>
        </div>
      ) : (
        <button
          type="button"
          onClick={() => inputRef.current?.click()}
          disabled={uploading}
          className="text-sm px-3 py-1.5 border border-slate-300 dark:border-slate-600 rounded-lg hover:bg-slate-50 dark:hover:bg-slate-700"
        >
          {uploading ? "Uploading..." : "Upload document"}
        </button>
      )}
      <input
        ref={inputRef}
        type="file"
        accept=".pdf,.jpg,.jpeg,.png"
        onChange={handleChange}
        className="hidden"
      />
    </div>
  );
}
