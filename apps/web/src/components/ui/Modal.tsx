"use client";

import { useEffect, useId } from "react";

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
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        aria-describedby={description ? descId : undefined}
        className={`card-soft max-h-[calc(100dvh-2rem)] w-full overflow-y-auto ${maxWidthClass} p-4 sm:p-6 animate-slide-up`}
      >
        <h2 id={titleId} className="mb-2 break-words text-lg font-bold text-ink-900">
          {title}
        </h2>
        {description && (
          <p id={descId} className="mb-5 whitespace-pre-line break-words text-sm text-ink-700">
            {description}
          </p>
        )}
        {children}
      </div>
    </div>
  );
}
