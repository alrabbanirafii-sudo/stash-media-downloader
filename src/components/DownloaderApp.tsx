"use client";

import dynamic from "next/dynamic";
import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { getVideoInfo } from "@/app/actions";
import { useDownload } from "@/hooks/useDownload";
import type { DownloadFormat, DownloadRecord, VideoQuality } from "@/lib/db";
import {
  loadPreferencesSafe,
  pickInitialQuality,
  savePreferencesSafe,
} from "@/lib/preferences";
import type { VideoInfo, VideoOption } from "@/types/video";
import { ClipboardSuggestion } from "./ClipboardSuggestion";
import { DownloadButton } from "./DownloadButton";
import { ErrorMessage } from "./ErrorMessage";
import { LinkInput } from "./LinkInput";
import { PreviewCard, PreviewCardSkeleton } from "./PreviewCard";
import { ThemeToggle } from "./ThemeToggle";

const HistoryList = dynamic(
  () => import("./HistoryList").then((mod) => mod.HistoryList),
  {
    ssr: false,
    loading: () => (
      <div className="rounded-card border border-border bg-surface p-4 text-xs text-ink-muted">
        Memuat riwayat...
      </div>
    ),
  }
);

export function DownloaderApp() {
  const [urlInput, setUrlInput] = useState("");
  const [activeUrl, setActiveUrl] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [video, setVideo] = useState<VideoInfo | null>(null);
  const [fetchError, setFetchError] = useState<string | null>(null);

  const [format, setFormat] = useState<DownloadFormat>("mp4");
  const [defaultQuality, setDefaultQuality] = useState<VideoQuality>("720p");
  const [selectedQuality, setSelectedQuality] = useState<VideoQuality | null>(
    "720p"
  );
  const [qualityFallbackNotice, setQualityFallbackNotice] = useState<
    string | null
  >(null);
  const [historyRefreshKey, setHistoryRefreshKey] = useState(0);
  const [lastRedownload, setLastRedownload] = useState<DownloadRecord | null>(
    null
  );

  const handleHistoryChange = useCallback(() => {
    setHistoryRefreshKey((prev) => prev + 1);
  }, []);

  const download = useDownload({ onHistoryChange: handleHistoryChange });

  useEffect(() => {
    let active = true;
    void loadPreferencesSafe().then((prefs) => {
      if (!active) return;
      setFormat(prefs.defaultFormat);
      setDefaultQuality(prefs.defaultQuality);
      setSelectedQuality(prefs.defaultQuality);
    });
    return () => {
      active = false;
    };
  }, []);

  function findOption(
    info: VideoInfo,
    targetFormat: DownloadFormat,
    targetQuality: VideoQuality | null
  ): VideoOption | undefined {
    return targetFormat === "mp3"
      ? info.options.find((opt) => opt.format === "mp3" && opt.available)
      : info.options.find(
          (opt) =>
            opt.format === "mp4" &&
            opt.quality === targetQuality &&
            opt.available
        );
  }

  async function fetchInfo(normalizedUrl: string) {
    download.reset();
    setLoading(true);
    setFetchError(null);
    setVideo(null);
    setActiveUrl(normalizedUrl);
    setQualityFallbackNotice(null);

    const result = await getVideoInfo(normalizedUrl);
    setLoading(false);

    if (!result.ok) {
      setFetchError(result.message);
      if (result.code === "RATE_LIMITED") {
        download.setRateLimitCooldown(result.retryAfterSeconds ?? 30);
      }
      return;
    }

    setVideo(result.data);
    const mp3Available = result.data.options.some(
      (opt) => opt.format === "mp3" && opt.available
    );
    if (format === "mp3" && !mp3Available) {
      setFormat("mp4");
    }

    const picked = pickInitialQuality(defaultQuality, result.data.options);
    setSelectedQuality(picked.quality);
    setQualityFallbackNotice(picked.notice);
  }

  function handleStartDownload() {
    if (!video) return;
    const option = findOption(video, format, selectedQuality);
    if (!option) return;

    void download.startDownload({
      sourceUrl: video.normalizedUrl,
      videoCode: video.videoCode,
      title: video.title,
      creatorName: video.creatorName,
      thumbnailUrl: video.thumbnail,
      format,
      quality: format === "mp3" ? null : selectedQuality,
      estimatedSizeBytes: option.estimatedSizeBytes,
    });
  }

  function handleRedownload(item: DownloadRecord) {
    setLastRedownload(item);
    setUrlInput(item.sourceUrl);
    setActiveUrl(item.sourceUrl);
    setFetchError(null);

    void download.startDownload({
      sourceUrl: item.sourceUrl,
      videoCode: item.videoCode,
      title: item.title,
      creatorName: item.creatorName,
      thumbnailUrl: item.thumbnailUrl,
      format: item.format,
      quality: item.format === "mp3" ? null : item.quality,
      estimatedSizeBytes: item.fileSizeBytes > 0 ? item.fileSizeBytes : null,
    });
  }

  function handleFormatChange(nextFormat: DownloadFormat) {
    setFormat(nextFormat);
    if (nextFormat === "mp4" && video) {
      const picked = pickInitialQuality(defaultQuality, video.options);
      setQualityFallbackNotice(picked.notice);
    } else {
      setQualityFallbackNotice(null);
    }
    if (download.status !== "downloading") {
      download.reset();
    }
    void savePreferencesSafe(nextFormat, defaultQuality);
  }

  function handleQualityChange(nextQuality: VideoQuality) {
    setSelectedQuality(nextQuality);
    setDefaultQuality(nextQuality);
    setQualityFallbackNotice(null);
    if (download.status !== "downloading") {
      download.reset();
    }
    void savePreferencesSafe(format, nextQuality);
  }

  function handleClear() {
    download.reset();
    setUrlInput("");
    setActiveUrl(null);
    setVideo(null);
    setFetchError(null);
    setQualityFallbackNotice(null);
  }

  const canDownload = Boolean(
    video && findOption(video, format, selectedQuality)
  );

  return (
    <div className="mx-auto flex min-h-[calc(100dvh-3px)] w-full max-w-lg flex-col px-4 py-6">
      <header className="mb-5">
        <div className="flex items-start justify-between gap-3">
          <h1 className="text-xl font-bold tracking-tight text-ink sm:text-2xl">
            TikTok Downloader Tanpa Watermark
          </h1>
          <ThemeToggle />
        </div>
        <p className="mt-1 text-sm leading-relaxed text-ink-muted">
          Tempel link video, pilih MP4 atau MP3, lalu unduh langsung. Tanpa
          login dan tanpa iklan.
        </p>
      </header>

      <main className="flex-1 space-y-4">
        <ClipboardSuggestion
          currentInput={urlInput}
          onAccept={(normalizedUrl, rawUrl) => {
            setUrlInput(rawUrl);
            void fetchInfo(normalizedUrl);
          }}
        />

        <LinkInput
          value={urlInput}
          onChange={setUrlInput}
          onValidLink={(normalizedUrl) => {
            void fetchInfo(normalizedUrl);
          }}
          onClear={handleClear}
          disabled={loading || download.status === "downloading"}
        />

        {loading && <PreviewCardSkeleton />}

        {!loading && fetchError && (
          <ErrorMessage
            message={fetchError}
            onRetry={activeUrl ? () => void fetchInfo(activeUrl) : undefined}
            retryDisabled={download.cooldownSeconds > 0}
            retryLabel={
              download.cooldownSeconds > 0
                ? `Tunggu ${download.cooldownSeconds} detik`
                : "Coba lagi"
            }
          />
        )}

        {!loading && !fetchError && !video && download.status !== "idle" && (
          <div className="rounded-card border border-border bg-surface p-4">
            {download.status === "error" && download.errorMessage && (
              <div className="mb-3">
                <ErrorMessage message={download.errorMessage} />
              </div>
            )}
            <DownloadButton
              status={download.status}
              receivedBytes={download.receivedBytes}
              totalBytes={download.totalBytes}
              fileName={download.fileName}
              cooldownSeconds={download.cooldownSeconds}
              disabled={false}
              onDownload={() => {
                if (lastRedownload) {
                  handleRedownload(lastRedownload);
                } else {
                  download.reset();
                }
              }}
              onCancel={download.cancel}
              onResetForNew={handleClear}
            />
          </div>
        )}

        {!loading && !fetchError && video && (
          <PreviewCard
            video={video}
            format={format}
            selectedQuality={selectedQuality}
            qualityFallbackNotice={qualityFallbackNotice}
            disabled={download.status === "downloading"}
            onFormatChange={handleFormatChange}
            onQualityChange={handleQualityChange}
          >
            {download.status === "error" && download.errorMessage && (
              <ErrorMessage
                message={download.errorMessage}
                onRetry={handleStartDownload}
                retryDisabled={download.cooldownSeconds > 0}
                retryLabel={
                  download.cooldownSeconds > 0
                    ? `Tunggu ${download.cooldownSeconds} detik`
                    : "Coba lagi"
                }
              />
            )}

            <DownloadButton
              status={download.status}
              receivedBytes={download.receivedBytes}
              totalBytes={download.totalBytes}
              fileName={download.fileName}
              cooldownSeconds={download.cooldownSeconds}
              disabled={!canDownload}
              onDownload={handleStartDownload}
              onCancel={download.cancel}
              onResetForNew={handleClear}
            />
          </PreviewCard>
        )}

        <HistoryList
          refreshKey={historyRefreshKey}
          downloading={download.status === "downloading"}
          onRedownload={handleRedownload}
        />
      </main>

      <footer className="mt-8 flex flex-col gap-3 border-t border-border pt-4 text-xs leading-relaxed text-ink-muted sm:flex-row sm:items-center sm:justify-between">
        <p>
          Tanpa login, tanpa pelacak, tanpa penyimpanan di server. Unduh hanya
          untuk keperluan pribadi dan hormati hak cipta pembuat konten.
        </p>
        <Link
          href="/cara-pakai"
          className="inline-flex min-h-11 shrink-0 items-center font-semibold text-accent underline underline-offset-4 hover:text-accent-hover"
        >
          Cara Pakai
        </Link>
      </footer>
    </div>
  );
}
