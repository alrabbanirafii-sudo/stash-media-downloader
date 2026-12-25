"use client";

import type { DownloadUiState } from "@/hooks/useDownload";
import { formatFileSize } from "@/lib/format";
import { CheckIcon, CloseIcon, DownloadIcon, RefreshIcon } from "./Icons";

interface DownloadButtonProps {
  status: DownloadUiState;
  receivedBytes: number;
  totalBytes: number;
  fileName: string | null;
  cooldownSeconds: number;
  disabled?: boolean;
  onDownload: () => void;
  onCancel: () => void;
  onResetForNew: () => void;
}

export function DownloadButton({
  status,
  receivedBytes,
  totalBytes,
  fileName,
  cooldownSeconds,
  disabled = false,
  onDownload,
  onCancel,
  onResetForNew,
}: DownloadButtonProps) {
  if (status === "downloading") {
    const pct =
      totalBytes > 0
        ? Math.min(100, Math.round((receivedBytes / totalBytes) * 100))
        : 0;
    const progressLabel =
      totalBytes > 0
        ? `Mengunduh ${formatFileSize(receivedBytes)} dari ${formatFileSize(totalBytes)}`
        : `Mengunduh ${formatFileSize(receivedBytes)}...`;

    return (
      <div className="space-y-3 rounded-control border border-border bg-surface-subtle/60 p-3.5">
        <div className="flex items-center justify-between gap-2 text-xs">
          <span
            role="status"
            aria-live="polite"
            className="font-medium text-ink"
          >
            {progressLabel}
          </span>
          {totalBytes > 0 && (
            <span className="font-mono font-medium tabular-nums text-ink-muted">
              {pct}%
            </span>
          )}
        </div>

        <div
          role="progressbar"
          aria-label="Progres unduhan"
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={pct}
          className="h-2.5 w-full overflow-hidden rounded-sm bg-border/80"
        >
          <div
            className="h-full bg-accent transition-[width] duration-150"
            style={{ width: `${pct}%` }}
          />
        </div>

        <button
          type="button"
          onClick={onCancel}
          className="inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-control border border-border-strong bg-surface px-4 text-sm font-semibold text-ink transition-colors hover:bg-surface-subtle active:bg-border/60"
        >
          <CloseIcon className="h-4 w-4" />
          <span>Batalkan</span>
        </button>
      </div>
    );
  }

  if (status === "done") {
    return (
      <div
        role="status"
        aria-live="polite"
        className="space-y-3 rounded-control border border-success-border/60 bg-success-bg p-3.5"
      >
        <div className="flex items-start gap-2 text-sm text-success">
          <CheckIcon className="mt-0.5 h-5 w-5 shrink-0" />
          <div className="min-w-0 flex-1">
            <p className="font-semibold">Unduhan selesai</p>
            {fileName && (
              <p className="mt-0.5 break-all font-mono text-xs text-success">
                Tersimpan: {fileName}
              </p>
            )}
          </div>
        </div>

        <div className="flex flex-col gap-2 sm:flex-row">
          <button
            type="button"
            onClick={onResetForNew}
            className="inline-flex min-h-11 flex-1 items-center justify-center gap-2 rounded-control bg-accent px-4 text-sm font-semibold text-surface transition-colors hover:bg-accent-hover active:bg-accent-active"
          >
            <span>Unduh video lain</span>
          </button>
          <button
            type="button"
            onClick={onDownload}
            disabled={cooldownSeconds > 0}
            className="inline-flex min-h-11 items-center justify-center gap-2 rounded-control border border-success-border bg-surface px-4 text-sm font-medium text-success transition-colors hover:bg-success-bg disabled:opacity-60"
          >
            <DownloadIcon className="h-4 w-4" />
            <span>Unduh lagi</span>
          </button>
        </div>
      </div>
    );
  }

  if (status === "cancelled") {
    return (
      <div
        role="status"
        aria-live="polite"
        className="space-y-3 rounded-control border border-warning-border/50 bg-warning-bg p-3.5"
      >
        <p className="text-sm font-medium text-warning">Unduhan dibatalkan.</p>
        <button
          type="button"
          onClick={onDownload}
          disabled={disabled || cooldownSeconds > 0}
          className="inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-control bg-accent px-4 text-sm font-semibold text-surface transition-colors hover:bg-accent-hover active:bg-accent-active disabled:bg-surface-subtle disabled:text-ink-muted"
        >
          <RefreshIcon className="h-4 w-4" />
          <span>
            {cooldownSeconds > 0
              ? `Tunggu ${cooldownSeconds} detik`
              : "Unduh lagi"}
          </span>
        </button>
      </div>
    );
  }

  const isDisabled = disabled || cooldownSeconds > 0;
  return (
    <button
      type="button"
      onClick={onDownload}
      disabled={isDisabled}
      className="inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-control bg-accent px-5 text-base font-semibold text-surface transition-colors hover:bg-accent-hover active:bg-accent-active disabled:border disabled:border-border disabled:bg-surface-subtle disabled:text-ink-muted"
    >
      <DownloadIcon className="h-5 w-5" />
      <span>
        {cooldownSeconds > 0 ? `Tunggu ${cooldownSeconds} detik` : "Unduh"}
      </span>
    </button>
  );
}
