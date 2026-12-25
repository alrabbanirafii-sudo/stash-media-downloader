"use client";

import { useCallback, useEffect, useState } from "react";
import { PLATFORM_CONFIG, PLATFORM_ORDER, type Platform } from "@/lib/app-config";
import {
  clearDownloads,
  deleteDownload,
  listDownloads,
  type DownloadRecord,
  type DownloadStatus,
} from "@/lib/db";
import { formatFileSize, formatRelativeDate } from "@/lib/format";
import { ConfirmDialog } from "./ConfirmDialog";
import {
  AlertIcon,
  CheckIcon,
  CloseIcon,
  CopyIcon,
  DownloadIcon,
  RefreshIcon,
  TrashIcon,
  VideoIcon,
} from "./Icons";

type HistoryFilter = "all" | Platform;

interface HistoryListProps {
  refreshKey: number;
  downloading?: boolean;
  onRedownload: (item: DownloadRecord) => void;
}

const FILTER_OPTIONS: ReadonlyArray<{ id: HistoryFilter; label: string }> = [
  { id: "all", label: "Semua" },
  ...PLATFORM_ORDER.map((id) => ({ id, label: PLATFORM_CONFIG[id].label })),
];

type PendingDialog =
  | { kind: "none" }
  | { kind: "single"; item: DownloadRecord }
  | { kind: "all" };

function StatusBadge({ status }: { status: DownloadStatus }) {
  if (status === "selesai") {
    return (
      <span className="inline-flex items-center gap-1 rounded-chip border border-success-border/40 bg-success-bg px-2 py-0.5 text-[11px] font-medium text-success">
        <CheckIcon className="h-3 w-3" />
        <span>Selesai</span>
      </span>
    );
  }
  if (status === "dibatalkan") {
    return (
      <span className="inline-flex items-center gap-1 rounded-chip border border-warning-border/40 bg-warning-bg px-2 py-0.5 text-[11px] font-medium text-warning">
        <CloseIcon className="h-3 w-3" />
        <span>Dibatalkan</span>
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1 rounded-chip border border-error-border/40 bg-error-bg px-2 py-0.5 text-[11px] font-medium text-error">
      <AlertIcon className="h-3 w-3" />
      <span>Gagal</span>
    </span>
  );
}

function HistoryThumbnail({
  src,
  alt,
}: {
  src: string;
  alt: string;
}) {
  const [failed, setFailed] = useState(false);

  return (
    <div className="h-16 w-12 shrink-0 overflow-hidden rounded-chip border border-border bg-surface-subtle">
      {src && !failed ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={src}
          alt={alt}
          width={48}
          height={64}
          loading="lazy"
          referrerPolicy="no-referrer"
          onError={() => setFailed(true)}
          className="h-full w-full object-cover"
        />
      ) : (
        <div className="flex h-full w-full items-center justify-center text-ink-muted">
          <VideoIcon className="h-4 w-4" />
        </div>
      )}
    </div>
  );
}

export function HistoryList({
  refreshKey,
  downloading = false,
  onRedownload,
}: HistoryListProps) {
  const [filter, setFilter] = useState<HistoryFilter>("all");
  const [items, setItems] = useState<DownloadRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [dialog, setDialog] = useState<PendingDialog>({ kind: "none" });
  const targetPlatform: Platform | undefined =
    filter === "all" ? undefined : filter;
  const activeFilterLabel =
    filter === "all" ? "semua platform" : PLATFORM_CONFIG[filter].label;

  const loadItems = useCallback(async () => {
    try {
      const records = await listDownloads(targetPlatform);
      setItems(records);
      setError(null);
    } catch (err) {
      const msg =
        err instanceof Error && err.message
          ? err.message
          : "Riwayat tidak bisa dibuka di browser ini. Unduhan tetap bisa dipakai seperti biasa.";
      setError(msg);
    } finally {
      setLoading(false);
    }
  }, [targetPlatform]);

  useEffect(() => {
    let active = true;
    listDownloads(targetPlatform)
      .then((records) => {
        if (!active) return;
        setItems(records);
        setError(null);
      })
      .catch((err: unknown) => {
        if (!active) return;
        const msg =
          err instanceof Error && err.message
            ? err.message
            : "Riwayat tidak bisa dibuka di browser ini. Unduhan tetap bisa dipakai seperti biasa.";
        setError(msg);
      })
      .finally(() => {
        if (!active) return;
        setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [targetPlatform, refreshKey]);

  async function handleCopyLink(item: DownloadRecord) {
    if (
      typeof navigator === "undefined" ||
      !navigator.clipboard ||
      typeof navigator.clipboard.writeText !== "function"
    ) {
      setError("Browser tidak mendukung salin otomatis. Silakan salin link manual.");
      return;
    }

    try {
      await navigator.clipboard.writeText(item.sourceUrl);
      setCopiedId(item.id);
      setNotice("Link disalin.");
      setTimeout(() => {
        setCopiedId((prev) => (prev === item.id ? null : prev));
      }, 2_500);
    } catch {
      setError("Gagal menyalin link ke clipboard.");
    }
  }

  async function handleConfirmDelete() {
    const current = dialog;
    setDialog({ kind: "none" });

    try {
      if (current.kind === "single") {
        await deleteDownload(current.item.id);
        setNotice("Item dihapus dari riwayat.");
        await loadItems();
      } else if (current.kind === "all") {
        await clearDownloads(targetPlatform);
        setNotice(
          filter === "all"
            ? "Semua riwayat sudah dibersihkan."
            : `Riwayat ${PLATFORM_CONFIG[filter].label} sudah dibersihkan.`
        );
        await loadItems();
      }
    } catch (err) {
      const msg =
        err instanceof Error && err.message
          ? err.message
          : "Gagal menghapus riwayat.";
      setError(msg);
    }
  }

  const emptyText =
    filter === "all"
      ? "Video, foto, carousel, atau story yang kamu unduh akan muncul di sini."
      : PLATFORM_CONFIG[filter].emptyHistoryText;

  const deleteAllLabel =
    filter === "all"
      ? "Hapus Semua Riwayat"
      : `Hapus Riwayat ${PLATFORM_CONFIG[filter].label}`;

  return (
    <section aria-labelledby="history-heading" className="space-y-3 pt-2">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 id="history-heading" className="text-base font-bold text-ink">
            Riwayat unduhan
          </h2>
          <p className="text-xs text-ink-muted">
            Tersimpan lokal di perangkat ini (maks. 20 terbaru per platform).
          </p>
        </div>

        {items.length > 0 && (
          <button
            type="button"
            onClick={() => setDialog({ kind: "all" })}
            className="inline-flex min-h-11 items-center gap-1.5 rounded-control border border-border-strong bg-surface px-3 text-xs font-medium text-error transition-colors hover:bg-error-bg active:bg-error-bg"
          >
            <TrashIcon className="h-3.5 w-3.5" />
            <span>{deleteAllLabel}</span>
          </button>
        )}
      </div>

      <div
        role="group"
        aria-label="Filter riwayat berdasarkan platform"
        className="flex flex-wrap items-center gap-2"
      >
        {FILTER_OPTIONS.map((opt) => {
          const active = filter === opt.id;
          return (
            <button
              key={opt.id}
              type="button"
              aria-pressed={active}
              onClick={() => {
                setNotice(null);
                setFilter(opt.id);
              }}
              className={`min-h-11 rounded-control border px-3.5 text-xs font-semibold transition-colors ${
                active
                  ? "border-accent bg-accent-soft text-accent-hover"
                  : "border-border bg-surface text-ink-muted hover:border-border-strong hover:text-ink"
              }`}
            >
              {opt.label}
            </button>
          );
        })}
      </div>

      {notice && (
        <p
          role="status"
          aria-live="polite"
          className="rounded-chip border border-success-border/40 bg-success-bg px-3 py-2 text-xs font-medium text-success"
        >
          {notice}
        </p>
      )}

      {loading && (
        <div
          role="status"
          aria-live="polite"
          className="space-y-2 rounded-card border border-border bg-surface p-4"
        >
          <p className="text-xs text-ink-muted">Memuat riwayat...</p>
          <div className="flex gap-3">
            <div className="h-16 w-12 shrink-0 rounded-chip bg-surface-subtle" />
            <div className="flex-1 space-y-2 py-1">
              <div className="h-3.5 w-3/4 rounded bg-surface-subtle" />
              <div className="h-3 w-1/2 rounded bg-surface-subtle" />
            </div>
          </div>
        </div>
      )}

      {!loading && error && (
        <div
          role="alert"
          className="rounded-card border border-warning-border/50 bg-warning-bg p-4 text-xs leading-relaxed text-warning"
        >
          {error}
        </div>
      )}

      {!loading && !error && items.length === 0 && (
        <div className="rounded-card border border-dashed border-border bg-surface-subtle/40 px-4 py-6 text-center">
          <p className="text-sm font-medium text-ink">Belum ada unduhan</p>
          <p className="mt-1 text-xs text-ink-muted">{emptyText}</p>
        </div>
      )}

      {!loading && !error && items.length > 0 && (
        <ul className="space-y-2.5">
          {items.map((item) => {
            const itemPlatform: Platform =
              item.platform === "instagram" ? "instagram" : "tiktok";
            const baseSpec =
              item.format === "mp3"
                ? "MP3"
                : item.format === "jpg"
                  ? "JPG"
                  : item.quality
                    ? `MP4 ${item.quality}`
                    : "MP4";
            const specLabel = item.slideIndex
              ? `${baseSpec} · Slide ${item.slideIndex}`
              : baseSpec;
            const isRetry = item.status !== "selesai";

            return (
              <li
                key={item.id}
                className="rounded-card border border-border bg-surface p-3"
              >
                <div className="flex gap-3">
                  <HistoryThumbnail
                    src={item.thumbnailUrl}
                    alt={`Thumbnail ${item.title}`}
                  />

                  <div className="min-w-0 flex-1">
                    <div className="flex items-start justify-between gap-2">
                      <p className="line-clamp-2 text-sm font-semibold leading-snug text-ink">
                        {item.title}
                      </p>
                      <StatusBadge status={item.status} />
                    </div>

                    <div className="mt-1.5 flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs text-ink-muted">
                      <span className="rounded-chip border border-border bg-surface-subtle px-2 py-0.5 text-[11px] font-semibold text-ink">
                        {PLATFORM_CONFIG[itemPlatform].label}
                      </span>
                      <span className="font-mono font-medium text-ink">
                        {specLabel}
                      </span>
                      <span className="font-mono tabular-nums">
                        {formatFileSize(item.fileSizeBytes)}
                      </span>
                      <span>{formatRelativeDate(item.createdAt)}</span>
                    </div>

                    <div className="mt-2.5 flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        disabled={downloading}
                        onClick={() => onRedownload(item)}
                        className="inline-flex min-h-11 items-center gap-1.5 rounded-control border border-border-strong bg-surface px-3 text-xs font-semibold text-ink transition-colors hover:bg-surface-subtle active:bg-border/50 disabled:opacity-60"
                      >
                        {isRetry ? (
                          <RefreshIcon className="h-3.5 w-3.5" />
                        ) : (
                          <DownloadIcon className="h-3.5 w-3.5" />
                        )}
                        <span>{isRetry ? "Coba lagi" : "Unduh ulang"}</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => void handleCopyLink(item)}
                        className="inline-flex min-h-11 items-center gap-1.5 rounded-control border border-border bg-surface px-3 text-xs font-medium text-ink transition-colors hover:bg-surface-subtle active:bg-border/50"
                      >
                        {copiedId === item.id ? (
                          <>
                            <CheckIcon className="h-3.5 w-3.5 text-success" />
                            <span>Link disalin</span>
                          </>
                        ) : (
                          <>
                            <CopyIcon className="h-3.5 w-3.5" />
                            <span>Salin link</span>
                          </>
                        )}
                      </button>

                      <button
                        type="button"
                        aria-label={`Hapus ${item.title} dari riwayat`}
                        onClick={() => setDialog({ kind: "single", item })}
                        className="inline-flex min-h-11 min-w-11 items-center justify-center rounded-control border border-border bg-surface text-ink-muted transition-colors hover:border-error-border hover:bg-error-bg hover:text-error"
                      >
                        <TrashIcon className="h-4 w-4" />
                      </button>
                    </div>
                  </div>
                </div>
              </li>
            );
          })}
        </ul>
      )}

      <ConfirmDialog
        open={dialog.kind !== "none"}
        title={
          dialog.kind === "all"
            ? filter === "all"
              ? "Hapus seluruh riwayat?"
              : `Hapus seluruh riwayat ${PLATFORM_CONFIG[filter].label}?`
            : "Hapus dari riwayat?"
        }
        description={
          dialog.kind === "all"
            ? `Semua catatan unduhan ${activeFilterLabel} di perangkat ini akan dihapus. File yang sudah tersimpan tidak ikut terhapus.`
            : "Catatan unduhan ini akan dihapus dari daftar riwayat. File yang sudah tersimpan tidak ikut terhapus."
        }
        confirmLabel={dialog.kind === "all" ? "Hapus semua" : "Hapus"}
        onConfirm={() => void handleConfirmDelete()}
        onCancel={() => setDialog({ kind: "none" })}
      />
    </section>
  );
}
