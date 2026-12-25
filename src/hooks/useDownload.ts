"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import {
  addDownload,
  listDownloads,
  type DownloadFormat,
  type DownloadStatus,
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

export interface UseDownloadReturn {
  status: DownloadUiState;
  receivedBytes: number;
  totalBytes: number;
  fileName: string | null;
  errorCode: AppErrorCode | null;
  errorMessage: string | null;
  cooldownSeconds: number;
  activeVideoCode: string | null;
  startDownload: (params: StartDownloadParams) => Promise<void>;
  cancel: () => void;
  reset: () => void;
  setRateLimitCooldown: (seconds: number) => void;
}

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
  }, 1_000);
}

async function computeDuplicateIndex(
  videoCode: string,
  format: DownloadFormat,
  quality: VideoQuality | null
): Promise<number | undefined> {
  try {
    const items = await listDownloads();
    const matches = items.filter(
      (item) =>
        item.status === "selesai" &&
        item.videoCode === videoCode &&
        item.format === format &&
        item.quality === quality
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
      sourceUrl: params.sourceUrl,
      videoCode: params.videoCode,
      title: params.title,
      creatorName: params.creatorName,
      thumbnailUrl: params.thumbnailUrl,
      format: params.format,
      quality: params.format === "mp3" ? null : params.quality,
      fileSizeBytes,
      status,
    });
    onHistoryChange?.();
  } catch {
    // Jika IndexedDB tidak tersedia (mis. mode privat), jangan hentikan alur unduhan.
  }
}

export function useDownload(options: UseDownloadOptions = {}): UseDownloadReturn {
  const { onHistoryChange } = options;
  const abortRef = useRef<AbortController | null>(null);
  const manualCancelRef = useRef(false);

  const [status, setStatus] = useState<DownloadUiState>("idle");
  const [receivedBytes, setReceivedBytes] = useState(0);
  const [totalBytes, setTotalBytes] = useState(0);
  const [fileName, setFileName] = useState<string | null>(null);
  const [errorCode, setErrorCode] = useState<AppErrorCode | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [cooldownSeconds, setCooldownSeconds] = useState(0);
  const [activeVideoCode, setActiveVideoCode] = useState<string | null>(null);

  useEffect(() => {
    if (cooldownSeconds <= 0) return;
    const timer = setInterval(() => {
      setCooldownSeconds((prev) => (prev <= 1 ? 0 : prev - 1));
    }, 1_000);
    return () => clearInterval(timer);
  }, [cooldownSeconds]);

  useEffect(() => {
    return () => {
      abortRef.current?.abort();
    };
  }, []);

  const setRateLimitCooldown = useCallback((seconds: number) => {
    const safeSeconds = Math.max(1, Math.min(300, Math.ceil(seconds)));
    setCooldownSeconds(safeSeconds);
  }, []);

  const reset = useCallback(() => {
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
  }, []);

  const cancel = useCallback(() => {
    if (!abortRef.current) return;
    manualCancelRef.current = true;
    abortRef.current.abort();
  }, []);

  const startDownload = useCallback(
    async (params: StartDownloadParams) => {
      if (abortRef.current) {
        abortRef.current.abort();
      }

      const controller = new AbortController();
      abortRef.current = controller;
      manualCancelRef.current = false;

      const qualityForFormat = params.format === "mp3" ? null : params.quality;
      const duplicateIndex = await computeDuplicateIndex(
        params.videoCode,
        params.format,
        qualityForFormat
      );
      const resolvedFileName = buildFileName(
        params.videoCode,
        qualityForFormat,
        params.format,
        duplicateIndex
      );

      setStatus("downloading");
      setReceivedBytes(0);
      setTotalBytes(params.estimatedSizeBytes ?? 0);
      setFileName(resolvedFileName);
      setErrorCode(null);
      setErrorMessage(null);
      setActiveVideoCode(params.videoCode);

      const query = new URLSearchParams({
        url: params.sourceUrl,
        format: params.format,
      });
      if (qualityForFormat) {
        query.set("quality", qualityForFormat);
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
          return;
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
          return;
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
            return;
          }
          setStatus("error");
          setErrorCode("NETWORK_ERROR");
          setErrorMessage(
            "Unduhan tidak lengkap karena koneksi terputus. Coba lagi."
          );
          await saveHistorySafe(params, "gagal", received, onHistoryChange);
          return;
        }

        const mimeType =
          params.format === "mp3" ? "audio/mpeg" : "video/mp4";
        const blob = new Blob(chunks as BlobPart[], { type: mimeType });
        triggerBlobDownload(blob, resolvedFileName);

        setTotalBytes(received);
        setStatus("done");
        await saveHistorySafe(params, "selesai", received, onHistoryChange);
      } catch (error) {
        const wasAbort =
          manualCancelRef.current ||
          controller.signal.aborted ||
          (error instanceof DOMException && error.name === "AbortError") ||
          (error instanceof Error && error.name === "AbortError");

        if (wasAbort) {
          setStatus("cancelled");
          await saveHistorySafe(params, "dibatalkan", received, onHistoryChange);
          return;
        }

        setStatus("error");
        setErrorCode("NETWORK_ERROR");
        setErrorMessage(ERROR_MESSAGES.NETWORK_ERROR);
        await saveHistorySafe(params, "gagal", received, onHistoryChange);
      } finally {
        if (abortRef.current === controller) {
          abortRef.current = null;
        }
      }
    },
    [onHistoryChange, setRateLimitCooldown]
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
    startDownload,
    cancel,
    reset,
    setRateLimitCooldown,
  };
}
