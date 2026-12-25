"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import {
  addDownload,
  listDownloads,
  type DownloadFormat,
  type DownloadPlatform,
  type DownloadStatus,
  type MediaKind,
  type VideoQuality,
} from "@/lib/db";
import { ERROR_MESSAGES, type AppErrorCode } from "@/lib/errors";
import { buildFileName } from "@/lib/format";

export type DownloadUiState =
  | "idle"
  | "downloading"
  | "done"
  | "error"
  | "cancelled";

export interface StartDownloadParams {
  platform: DownloadPlatform;
  mediaKind?: MediaKind;
  slideIndex?: number | null;
  sourceUrl: string;
  videoCode: string;
  title: string;
  creatorName: string;
  thumbnailUrl: string;
  format: DownloadFormat;
  quality: VideoQuality | null;
  estimatedSizeBytes: number | null;
}

export interface UseDownloadOptions {
  onHistoryChange?: () => void;
}

export interface BatchProgress {
  current: number;
  total: number;
}

export interface UseDownloadReturn {
  status: DownloadUiState;
  receivedBytes: number;
  totalBytes: number;
  fileName: string | null;
  errorCode: AppErrorCode | null;
  errorMessage: string | null;
  cooldownSeconds: number;
  activeVideoCode: string | null;
  activeSlideIndex: number | null;
  downloadedSlides: Record<number, boolean>;
  batchProgress: BatchProgress | null;
  startDownload: (params: StartDownloadParams) => Promise<boolean>;
  startBatchDownload: (items: StartDownloadParams[]) => Promise<void>;
  cancel: () => void;
  reset: () => void;
  setRateLimitCooldown: (seconds: number) => void;
}

const BATCH_DELAY_MS = 350;

function triggerBlobDownload(blob: Blob, fileName: string): void {
  const objectUrl = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = objectUrl;
  anchor.download = fileName;
  anchor.rel = "noopener";
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  setTimeout(() => {
    URL.revokeObjectURL(objectUrl);
  }, 10_000);
}

async function computeDuplicateIndex(
  platform: DownloadPlatform,
  videoCode: string,
  format: DownloadFormat,
  quality: VideoQuality | null,
  slideIndex: number | null
): Promise<number | undefined> {
  try {
    const items = await listDownloads(platform);
    const matches = items.filter(
      (item) =>
        item.status === "selesai" &&
        item.videoCode === videoCode &&
        item.format === format &&
        item.quality === quality &&
        (item.slideIndex ?? null) === slideIndex
    ).length;
    return matches >= 1 ? matches + 1 : undefined;
  } catch {
    return undefined;
  }
}

async function saveHistorySafe(
  params: StartDownloadParams,
  status: DownloadStatus,
  fileSizeBytes: number,
  onHistoryChange?: () => void
): Promise<void> {
  try {
    await addDownload({
      platform: params.platform,
      mediaKind: params.mediaKind,
      slideIndex: params.slideIndex ?? null,
      sourceUrl: params.sourceUrl,
      videoCode: params.videoCode,
      title: params.title,
      creatorName: params.creatorName,
      thumbnailUrl: params.thumbnailUrl,
      format: params.format,
      quality: params.format === "mp4" ? params.quality : null,
      fileSizeBytes,
      status,
    });
    onHistoryChange?.();
  } catch {
    // Jika IndexedDB tidak tersedia (mis. mode privat), jangan hentikan alur unduhan.
  }
}

function getMimeType(format: DownloadFormat): string {
  if (format === "mp3") return "audio/mpeg";
  if (format === "jpg") return "image/jpeg";
  return "video/mp4";
}

function waitMs(ms: number, signal: AbortSignal): Promise<boolean> {
  return new Promise((resolve) => {
    if (signal.aborted) {
      resolve(false);
      return;
    }
    const timer = setTimeout(() => {
      signal.removeEventListener("abort", onAbort);
      resolve(true);
    }, ms);
    const onAbort = () => {
      clearTimeout(timer);
      resolve(false);
    };
    signal.addEventListener("abort", onAbort, { once: true });
  });
}

export function useDownload(options: UseDownloadOptions = {}): UseDownloadReturn {
  const { onHistoryChange } = options;
  const abortRef = useRef<AbortController | null>(null);
  const manualCancelRef = useRef(false);
  const batchAbortRef = useRef<AbortController | null>(null);

  const [status, setStatus] = useState<DownloadUiState>("idle");
  const [receivedBytes, setReceivedBytes] = useState(0);
  const [totalBytes, setTotalBytes] = useState(0);
  const [fileName, setFileName] = useState<string | null>(null);
  const [errorCode, setErrorCode] = useState<AppErrorCode | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [cooldownSeconds, setCooldownSeconds] = useState(0);
  const [activeVideoCode, setActiveVideoCode] = useState<string | null>(null);
  const [activeSlideIndex, setActiveSlideIndex] = useState<number | null>(null);
  const [downloadedSlides, setDownloadedSlides] = useState<Record<number, boolean>>({});
  const [batchProgress, setBatchProgress] = useState<BatchProgress | null>(null);

  useEffect(() => {
    if (cooldownSeconds <= 0) return;
    const timer = setInterval(() => {
      setCooldownSeconds((prev) => (prev <= 1 ? 0 : prev - 1));
    }, 1_000);
    return () => clearInterval(timer);
  }, [cooldownSeconds]);

  useEffect(() => {
    return () => {
      batchAbortRef.current?.abort();
      abortRef.current?.abort();
    };
  }, []);

  const setRateLimitCooldown = useCallback((seconds: number) => {
    const safeSeconds = Math.max(1, Math.min(300, Math.ceil(seconds)));
    setCooldownSeconds(safeSeconds);
  }, []);

  const reset = useCallback(() => {
    batchAbortRef.current?.abort();
    batchAbortRef.current = null;
    abortRef.current?.abort();
    abortRef.current = null;
    manualCancelRef.current = false;
    setStatus("idle");
    setReceivedBytes(0);
    setTotalBytes(0);
    setFileName(null);
    setErrorCode(null);
    setErrorMessage(null);
    setActiveVideoCode(null);
    setActiveSlideIndex(null);
    setDownloadedSlides({});
    setBatchProgress(null);
  }, []);

  const cancel = useCallback(() => {
    manualCancelRef.current = true;
    batchAbortRef.current?.abort();
    abortRef.current?.abort();
  }, []);

  const runSingleDownload = useCallback(
    async (
      params: StartDownloadParams,
      keepBatchState: boolean
    ): Promise<{
      ok: boolean;
      errorCode: AppErrorCode | null;
      errorMessage: string | null;
    }> => {
      if (abortRef.current) {
        abortRef.current.abort();
      }

      const controller = new AbortController();
      abortRef.current = controller;
      if (!keepBatchState) {
        manualCancelRef.current = false;
      }

      const slideIndex =
        typeof params.slideIndex === "number" && params.slideIndex >= 1
          ? params.slideIndex
          : null;
      const qualityForFormat = params.format === "mp4" ? params.quality : null;
      const duplicateIndex = await computeDuplicateIndex(
        params.platform,
        params.videoCode,
        params.format,
        qualityForFormat,
        slideIndex
      );
      const resolvedFileName = buildFileName(
        params.videoCode,
        qualityForFormat,
        params.format,
        duplicateIndex,
        params.platform,
        slideIndex
      );

      setStatus("downloading");
      setReceivedBytes(0);
      setTotalBytes(params.estimatedSizeBytes ?? 0);
      setFileName(resolvedFileName);
      setErrorCode(null);
      setErrorMessage(null);
      setActiveVideoCode(params.videoCode);
      setActiveSlideIndex(slideIndex);

      const query = new URLSearchParams({
        url: params.sourceUrl,
        platform: params.platform,
        format: params.format,
      });
      if (qualityForFormat) {
        query.set("quality", qualityForFormat);
      }
      if (slideIndex) {
        query.set("item", String(slideIndex));
      }
      if (duplicateIndex) {
        query.set("dup", String(duplicateIndex));
      }

      let received = 0;

      try {
        const response = await fetch(`/api/download?${query.toString()}`, {
          method: "GET",
          signal: controller.signal,
          cache: "no-store",
        });

        if (!response.ok) {
          let code: AppErrorCode = "NETWORK_ERROR";
          let message = ERROR_MESSAGES.NETWORK_ERROR;

          try {
            const payload = (await response.json()) as {
              code?: AppErrorCode;
              message?: string;
            };
            if (payload.code && payload.code in ERROR_MESSAGES) {
              code = payload.code;
            } else if (response.status === 400) {
              code = "INVALID_PARAMS";
            } else if (response.status === 403) {
              code = "PRIVATE_VIDEO";
            } else if (response.status === 404) {
              code = "VIDEO_NOT_FOUND";
            } else if (response.status === 429) {
              code = "RATE_LIMITED";
            }
            message = payload.message || ERROR_MESSAGES[code];
          } catch {
            if (response.status === 429) {
              code = "RATE_LIMITED";
              message = ERROR_MESSAGES.RATE_LIMITED;
            }
          }

          if (response.status === 429 || code === "RATE_LIMITED") {
            const retryHeader = Number(response.headers.get("retry-after"));
            setRateLimitCooldown(
              Number.isFinite(retryHeader) && retryHeader > 0 ? retryHeader : 30
            );
          }

          setStatus("error");
          setErrorCode(code);
          setErrorMessage(message);
          await saveHistorySafe(
            params,
            "gagal",
            params.estimatedSizeBytes ?? 0,
            onHistoryChange
          );
          return { ok: false, errorCode: code, errorMessage: message };
        }

        if (!response.body) {
          setStatus("error");
          setErrorCode("NETWORK_ERROR");
          setErrorMessage(ERROR_MESSAGES.NETWORK_ERROR);
          await saveHistorySafe(
            params,
            "gagal",
            params.estimatedSizeBytes ?? 0,
            onHistoryChange
          );
          return {
            ok: false,
            errorCode: "NETWORK_ERROR",
            errorMessage: ERROR_MESSAGES.NETWORK_ERROR,
          };
        }

        const headerLengthRaw = Number(
          response.headers.get("content-length") ||
            response.headers.get("x-content-length")
        );
        const contentLengthHeader =
          Number.isFinite(headerLengthRaw) && headerLengthRaw > 0
            ? headerLengthRaw
            : 0;

        const expectedTotal =
          contentLengthHeader || params.estimatedSizeBytes || 0;
        setTotalBytes(expectedTotal);

        const reader = response.body.getReader();
        const chunks: Uint8Array[] = [];

        while (true) {
          const { done, value } = await reader.read();
          if (done) break;
          if (value && value.byteLength > 0) {
            chunks.push(value);
            received += value.byteLength;
            setReceivedBytes(received);
          }
        }

        const isComplete =
          !controller.signal.aborted &&
          (contentLengthHeader > 0
            ? received === contentLengthHeader
            : received > 0);

        if (!isComplete) {
          if (manualCancelRef.current || controller.signal.aborted) {
            setStatus("cancelled");
            await saveHistorySafe(params, "dibatalkan", received, onHistoryChange);
            return { ok: false, errorCode: null, errorMessage: null };
          }
          const incompleteMsg =
            "Unduhan tidak lengkap karena koneksi terputus. Coba lagi.";
          setStatus("error");
          setErrorCode("NETWORK_ERROR");
          setErrorMessage(incompleteMsg);
          await saveHistorySafe(params, "gagal", received, onHistoryChange);
          return {
            ok: false,
            errorCode: "NETWORK_ERROR",
            errorMessage: incompleteMsg,
          };
        }

        const blob = new Blob(chunks as BlobPart[], {
          type: getMimeType(params.format),
        });
        chunks.length = 0;
        triggerBlobDownload(blob, resolvedFileName);

        setTotalBytes(received);
        setStatus("done");
        if (slideIndex) {
          setDownloadedSlides((prev) => ({ ...prev, [slideIndex]: true }));
        }
        await saveHistorySafe(params, "selesai", received, onHistoryChange);
        return { ok: true, errorCode: null, errorMessage: null };
      } catch (error) {
        const wasAbort =
          manualCancelRef.current ||
          controller.signal.aborted ||
          (error instanceof DOMException && error.name === "AbortError") ||
          (error instanceof Error && error.name === "AbortError");

        if (wasAbort) {
          setStatus("cancelled");
          await saveHistorySafe(params, "dibatalkan", received, onHistoryChange);
          return { ok: false, errorCode: null, errorMessage: null };
        }

        setStatus("error");
        setErrorCode("NETWORK_ERROR");
        setErrorMessage(ERROR_MESSAGES.NETWORK_ERROR);
        await saveHistorySafe(params, "gagal", received, onHistoryChange);
        return {
          ok: false,
          errorCode: "NETWORK_ERROR",
          errorMessage: ERROR_MESSAGES.NETWORK_ERROR,
        };
      } finally {
        if (abortRef.current === controller) {
          abortRef.current = null;
        }
        if (!keepBatchState) {
          setActiveSlideIndex(null);
        }
      }
    },
    [onHistoryChange, setRateLimitCooldown]
  );

  const startDownload = useCallback(
    async (params: StartDownloadParams): Promise<boolean> => {
      batchAbortRef.current?.abort();
      batchAbortRef.current = null;
      setBatchProgress(null);
      const outcome = await runSingleDownload(params, false);
      return outcome.ok;
    },
    [runSingleDownload]
  );

  const startBatchDownload = useCallback(
    async (items: StartDownloadParams[]): Promise<void> => {
      if (items.length === 0) return;

      batchAbortRef.current?.abort();
      const batchController = new AbortController();
      batchAbortRef.current = batchController;
      manualCancelRef.current = false;

      setBatchProgress({ current: 0, total: items.length });

      let succeeded = 0;
      let failed = 0;
      let rateLimited = false;
      let lastErrorMessage: string | null = null;

      for (let i = 0; i < items.length; i += 1) {
        if (batchController.signal.aborted || manualCancelRef.current) {
          setStatus("cancelled");
          break;
        }

        setBatchProgress({ current: i + 1, total: items.length });
        const outcome = await runSingleDownload(items[i], true);
        if (outcome.ok) {
          succeeded += 1;
        } else if (manualCancelRef.current || batchController.signal.aborted) {
          setStatus("cancelled");
          break;
        } else {
          failed += 1;
          lastErrorMessage = outcome.errorMessage ?? ERROR_MESSAGES.NETWORK_ERROR;
          if (outcome.errorCode === "RATE_LIMITED") {
            rateLimited = true;
            break;
          }
        }

        if (i < items.length - 1) {
          const keepGoing = await waitMs(BATCH_DELAY_MS, batchController.signal);
          if (!keepGoing) {
            setStatus("cancelled");
            break;
          }
        }
      }

      if (batchAbortRef.current === batchController) {
        batchAbortRef.current = null;
      }
      setActiveSlideIndex(null);
      setBatchProgress(null);

      if (manualCancelRef.current || batchController.signal.aborted) {
        return;
      }

      if (failed === 0 && succeeded > 0) {
        setStatus("done");
        return;
      }

      if (failed > 0) {
        const remainingCount = Math.max(0, items.length - succeeded);
        setStatus("error");
        setErrorCode(rateLimited ? "RATE_LIMITED" : "NETWORK_ERROR");
        setErrorMessage(
          rateLimited
            ? `${succeeded} dari ${items.length} file berhasil diunduh sebelum terkena batas permintaan. Tunggu sebentar lalu lanjutkan ${remainingCount} slide sisanya.`
            : succeeded > 0
              ? `${succeeded} dari ${items.length} file berhasil diunduh, ${failed} gagal. Coba unduh ulang slide yang belum selesai.`
              : lastErrorMessage || "Gagal mengunduh file. Coba lagi sebentar."
        );
      }
    },
    [runSingleDownload]
  );

  return {
    status,
    receivedBytes,
    totalBytes,
    fileName,
    errorCode,
    errorMessage,
    cooldownSeconds,
    activeVideoCode,
    activeSlideIndex,
    downloadedSlides,
    batchProgress,
    startDownload,
    startBatchDownload,
    cancel,
    reset,
    setRateLimitCooldown,
  };
}
