"use client";

import { useState } from "react";
import { Button } from "./Button";
import { Modal } from "./Modal";
import { useT } from "@/lib/i18n";

interface ConfirmModalProps {
  title: string;
  message: string;
  danger?: boolean;
  busy?: boolean;
  requireText?: string;
  onConfirm: () => void;
  onCancel: () => void;
}

export function ConfirmModal({
  title,
  message,
  danger = false,
  busy = false,
  requireText,
  onConfirm,
  onCancel,
}: ConfirmModalProps) {
  const t = useT();
  const [typed, setTyped] = useState("");
  const locked = !!requireText && typed !== requireText;

  return (
    <Modal
      title={title}
      description={message}
      onClose={() => {
        if (!busy) onCancel();
      }}
    >
      {requireText && (
        <div className="mb-5">
          <label
            htmlFor="confirm-modal-typed-text"
            className="mb-1 block text-sm font-medium text-ink-700"
          >
            {t("type_text_to_confirm", { text: requireText })}
          </label>
          <input
            id="confirm-modal-typed-text"
            type="text"
            value={typed}
            onChange={(e) => setTyped(e.target.value)}
            disabled={busy}
            autoComplete="off"
            className="touch-target w-full rounded-[var(--radius-control)] border border-line bg-surface px-3 py-2 text-ink-900 outline-none focus:border-saed-500 focus:ring-1 focus:ring-saed-500"
          />
        </div>
      )}

      <div className="flex gap-2">
        <Button variant="secondary" onClick={onCancel} disabled={busy} className="flex-1">
          {t("cancel")}
        </Button>
        <Button
          variant={danger ? "danger" : "primary"}
          onClick={onConfirm}
          disabled={busy || locked}
          className="flex-1"
        >
          {busy ? t("saving") : t("confirm")}
        </Button>
      </div>
    </Modal>
  );
}
