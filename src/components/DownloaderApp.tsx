"use client";

import { useState } from "react";
import { getVideoInfo } from "@/app/actions";
import { useDownload } from "@/hooks/useDownload";
import type { DownloadFormat, VideoQuality } from "@/lib/db";
import type { VideoInfo, VideoOption } from "@/types/video";
import { DownloadButton } from "./DownloadButton";
import { ErrorMessage } from "./ErrorMessage";
import { LinkInput } from "./LinkInput";
import { PreviewCard, PreviewCardSkeleton } from "./PreviewCard";

const QUALITY_ORDER_DESC: readonly VideoQuality[] = [
  "1080p",
  "720p",
  "540p",
  "360p",
];

function selectAvailableQuality(
  preferred: VideoQuality,
  options: VideoOption[]
): { quality: VideoQuality | null; notice: string | null } {
  const exact = options.find(
    (opt) => opt.format === "mp4" && opt.quality === preferred && opt.available
  );
  if (exact?.quality) {
    return { quality: exact.quality, notice: null };
  }

  for (const candidate of QUALITY_ORDER_DESC) {
    const found = options.find(
      (opt) => opt.format === "mp4" && opt.quality === candidate && opt.available
    );
    if (found?.quality) {
      return {
        quality: found.quality,
        notice: `Kualitas ${preferred} tidak tersedia untuk video ini. Dipilih otomatis ke ${found.quality}.`,
      };
    }
  }

  return { quality: null, notice: null };
}

export function DownloaderApp() {
  const [urlInput, setUrlInput] = useState("");
  const [activeUrl, setActiveUrl] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [video, setVideo] = useState<VideoInfo | null>(null);
  const [fetchError, setFetchError] = useState<string | null>(null);

  const [format, setFormat] = useState<DownloadFormat>("mp4");
  const [selectedQuality, setSelectedQuality] = useState<VideoQuality | null>(
    "720p"
  );
  const [qualityFallbackNotice, setQualityFallbackNotice] = useState<
    string | null
  >(null);

  const download = useDownload();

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

    const picked = selectAvailableQuality(
      selectedQuality ?? "720p",
      result.data.options
    );
    setSelectedQuality(picked.quality);
    setQualityFallbackNotice(picked.notice);
  }

  function handleStartDownload() {
    if (!video) return;
    const option =
      format === "mp3"
        ? video.options.find((opt) => opt.format === "mp3" && opt.available)
        : video.options.find(
            (opt) =>
              opt.format === "mp4" &&
              opt.quality === selectedQuality &&
              opt.available
          );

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

  function handleClear() {
    download.reset();
    setUrlInput("");
    setActiveUrl(null);
    setVideo(null);
    setFetchError(null);
    setQualityFallbackNotice(null);
  }

  const canDownload = Boolean(
    video &&
      (format === "mp3"
        ? video.options.some((opt) => opt.format === "mp3" && opt.available)
        : selectedQuality &&
          video.options.some(
            (opt) =>
              opt.format === "mp4" &&
              opt.quality === selectedQuality &&
              opt.available
          ))
  );

  return (
    <div className="mx-auto flex min-h-[calc(100dvh-3px)] w-full max-w-lg flex-col px-4 py-6">
      <header className="mb-5">
        <h1 className="text-xl font-bold tracking-tight text-ink sm:text-2xl">
          TikTok Downloader Tanpa Watermark
        </h1>
        <p className="mt-1 text-sm leading-relaxed text-ink-muted">
          Tempel link video, pilih MP4 atau MP3, lalu unduh langsung. Tanpa
          login dan tanpa iklan.
        </p>
      </header>

      <main className="flex-1 space-y-4">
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

        {!loading && !fetchError && video && (
          <PreviewCard
            video={video}
            format={format}
            selectedQuality={selectedQuality}
            qualityFallbackNotice={qualityFallbackNotice}
            disabled={download.status === "downloading"}
            onFormatChange={(nextFormat) => {
              setFormat(nextFormat);
              setQualityFallbackNotice(null);
              if (download.status !== "downloading") {
                download.reset();
              }
            }}
            onQualityChange={(nextQuality) => {
              setSelectedQuality(nextQuality);
              setQualityFallbackNotice(null);
              if (download.status !== "downloading") {
                download.reset();
              }
            }}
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

        {!loading && !fetchError && !video && (
          <section
            aria-label="Informasi singkat"
            className="rounded-card border border-dashed border-border bg-surface-subtle/50 px-4 py-5 text-center"
          >
            <p className="text-sm font-medium text-ink">
              Belum ada video dipilih
            </p>
            <p className="mt-1 text-xs leading-relaxed text-ink-muted">
              Mendukung link{" "}
              <span className="font-mono text-[11px]">vt.tiktok.com</span>,{" "}
              <span className="font-mono text-[11px]">vm.tiktok.com</span>, dan{" "}
              <span className="font-mono text-[11px]">
                tiktok.com/@akun/video
              </span>
              .
            </p>
          </section>
        )}
      </main>

      <footer className="mt-8 border-t border-border pt-4 text-xs leading-relaxed text-ink-muted">
        Tanpa login, tanpa pelacak, tanpa penyimpanan di server. Unduh hanya
        untuk keperluan pribadi dan hormati hak cipta pembuat konten.
      </footer>
    </div>
  );
}
