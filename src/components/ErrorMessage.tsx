"use client";

import { AlertIcon, RefreshIcon } from "./Icons";

interface ErrorMessageProps {
  message: string;
  onRetry?: () => void;
  retryLabel?: string;
  retryDisabled?: boolean;
}

export function ErrorMessage({
  message,
  onRetry,
  retryLabel = "Coba lagi",
  retryDisabled = false,
}: ErrorMessageProps) {
  return (
    <div
      role="alert"
      aria-live="polite"
      className="rounded-card border border-error-border/60 bg-error-bg p-4"
    >
      <div className="flex items-start gap-2.5">
        <AlertIcon className="mt-0.5 h-5 w-5 shrink-0 text-error" />
        <div className="min-w-0 flex-1">
          <p className="text-sm font-medium leading-relaxed text-error">
            {message}
          </p>
          {onRetry && (
            <button
              type="button"
              onClick={onRetry}
              disabled={retryDisabled}
              className="mt-3 inline-flex min-h-11 items-center gap-2 rounded-control border border-error-border bg-surface px-3.5 text-sm font-medium text-error transition-colors hover:bg-error-bg active:bg-error-bg disabled:opacity-60"
            >
              <RefreshIcon className="h-4 w-4" />
              <span>{retryLabel}</span>
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
