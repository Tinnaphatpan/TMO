"use client";

import { useEffect, useId } from "react";
import { X } from "lucide-react";

interface ModalProps {
  title: string;
  description?: string;
  onClose: () => void;
  maxWidthClass?: string;
  children: React.ReactNode;
}

/**
 * Tier 2 Core Primitive — Accessible Modal Dialog (WAI-ARIA dialog pattern):
 * - role="dialog", aria-modal="true", aria-labelledby, aria-describedby
 * - Escape key dismissal + optional backdrop click dismissal
 */
export function Modal({
  title,
  description,
  onClose,
  maxWidthClass = "max-w-sm",
  children,
}: ModalProps) {
  const titleId = useId();
  const descId = useId();

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [onClose]);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 p-4 backdrop-blur-[2px]"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        aria-describedby={description ? descId : undefined}
        className={`card-soft max-h-[calc(100dvh-2rem)] w-full overflow-y-auto ${maxWidthClass} p-5 sm:p-6 animate-slide-up`}
      >
        <div className="mb-4 flex items-start justify-between gap-3">
          <div className="min-w-0">
            <h2 id={titleId} className="break-words text-lg font-bold text-ink-900">
              {title}
            </h2>
            {description && (
              <p id={descId} className="mt-1 whitespace-pre-line break-words text-sm text-ink-500">
                {description}
              </p>
            )}
          </div>
          <button
            type="button"
            aria-label="Close"
            onClick={onClose}
            className="shrink-0 rounded-lg border border-[var(--danger-border)] bg-[var(--danger-bg)] p-1.5 text-[var(--danger-fg)] transition-colors hover:border-[var(--danger-solid)] hover:bg-[var(--danger-solid)] hover:text-white"
          >
            <X className="h-4 w-4" aria-hidden />
          </button>
        </div>
        {children}
      </div>
    </div>
  );
}
