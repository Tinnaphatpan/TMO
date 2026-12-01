"use client";

import { useState } from "react";
import { api, getApiErrorMessage } from "@/lib/api-client";
import { Button } from "@/components/ui/Button";
import { Modal } from "@/components/ui/Modal";
import { Input } from "@/components/ui/FormControls";
import { AlertBanner } from "@/components/patterns/AlertBanner";
import { useT } from "@/lib/i18n";

interface Props {
  score: { id: string; value: number };
  student: { studentCode: string; name: string };
  onClose: () => void;
  onSubmitted: () => void;
}

/** SPEC §2.5 POST /api/score-edit-requests — offered once scoring is locked (SPEC §5.2). */
export function ScoreEditRequestModal({ score, student, onClose, onSubmitted }: Props) {
  const t = useT();
  const [newValue, setNewValue] = useState(String(score.value));
  const [reason, setReason] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const n = Number(newValue);
  const validValue = newValue !== "" && !Number.isNaN(n) && n >= 0 && n <= 10;

  async function handleSubmit() {
    setError(null);
    if (!validValue || reason.trim() === "") {
      setError(t("please_enter_the_new_score_0_10_and_a_reason"));
      return;
    }
    setSubmitting(true);
    try {
      await api.post("/score-edit-requests", { scoreId: score.id, newValue: n, reason });
      onSubmitted();
    } catch (err) {
      setError(getApiErrorMessage(err, t("failed_to_send_the_request")));
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <Modal
      title={t("request_a_score_edit")}
      description={t("code_name_current_score_score", {
        code: student.studentCode,
        name: student.name,
        score: score.value.toFixed(2),
      })}
      onClose={() => {
        if (!submitting) onClose();
      }}
    >
      <div className="space-y-3">
        <Input
          label={t("new_score_0_10")}
          type="number"
          min={0}
          max={10}
          step={0.5}
          value={newValue}
          onChange={(e) => setNewValue(e.target.value)}
        />
        <div>
          <label
            htmlFor="score-edit-reason"
            className="mb-1 block text-sm font-medium text-ink-700"
          >
            {t("reason")}
          </label>
          <textarea
            id="score-edit-reason"
            value={reason}
            onChange={(e) => setReason(e.target.value)}
            rows={3}
            className="w-full rounded-[var(--radius-control)] border border-line bg-surface px-3 py-2 text-sm text-ink-900"
          />
        </div>

        {error && <AlertBanner tone="error">{error}</AlertBanner>}

        <div className="flex gap-2">
          <Button variant="secondary" onClick={onClose} disabled={submitting} className="flex-1">
            {t("cancel")}
          </Button>
          <Button onClick={handleSubmit} disabled={submitting} className="flex-1">
            {submitting ? t("sending") : t("send_request")}
          </Button>
        </div>
      </div>
    </Modal>
  );
}
