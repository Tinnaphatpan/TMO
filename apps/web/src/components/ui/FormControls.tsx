import { InputHTMLAttributes, SelectHTMLAttributes, useId } from "react";

interface InputProps extends InputHTMLAttributes<HTMLInputElement> {
  label?: string;
  error?: string;
  helperText?: string;
}

/** Tier 2 Core Primitive — Accessible Text/Search Input with automatic label & error ARIA wiring. */
export function Input({
  label,
  error,
  helperText,
  id,
  className = "",
  ...props
}: InputProps) {
  const generatedId = useId();
  const inputId = id ?? generatedId;
  const messageId = `${inputId}-msg`;

  return (
    <div className="w-full">
      {label && (
        <label htmlFor={inputId} className="mb-1 block text-sm font-medium text-ink-700">
          {label}
        </label>
      )}
      <input
        id={inputId}
        aria-invalid={error ? true : undefined}
        aria-describedby={error || helperText ? messageId : undefined}
        className={`touch-target w-full rounded-[var(--radius-control)] border bg-surface px-3.5 py-2 text-sm text-ink-900 disabled:cursor-not-allowed disabled:opacity-60 ${
          error ? "border-[var(--danger-fg)]" : "border-line"
        } ${className}`}
        {...props}
      />
      {(error || helperText) && (
        <p
          id={messageId}
          className={`mt-1 text-xs ${error ? "text-state-active-fg" : "text-ink-500"}`}
        >
          {error ?? helperText}
        </p>
      )}
    </div>
  );
}

interface SelectProps extends SelectHTMLAttributes<HTMLSelectElement> {
  label?: string;
  error?: string;
}

/** Tier 2 Core Primitive — Accessible Select control using unified Design System tokens. */
export function Select({
  label,
  error,
  id,
  className = "",
  children,
  ...props
}: SelectProps) {
  const generatedId = useId();
  const selectId = id ?? generatedId;

  return (
    <div className="w-full">
      {label && (
        <label htmlFor={selectId} className="mb-1 block text-sm font-medium text-ink-700">
          {label}
        </label>
      )}
      <select
        id={selectId}
        aria-invalid={error ? true : undefined}
        className={`touch-target w-full rounded-[var(--radius-control)] border bg-surface px-3 py-2 text-sm text-ink-900 disabled:cursor-not-allowed disabled:opacity-60 ${
          error ? "border-[var(--danger-fg)]" : "border-line"
        } ${className}`}
        {...props}
      >
        {children}
      </select>
    </div>
  );
}
