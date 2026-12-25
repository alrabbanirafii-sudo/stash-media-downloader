"use client";

import { useState } from "react";
import { getVideoInfo } from "@/app/actions";
import type { DownloadFormat, VideoQuality } from "@/lib/db";
import type { VideoInfo, VideoOption } from "@/types/video";
import { LinkInput } from "./LinkInput";
import { PreviewCard, PreviewCardSkeleton } from "./PreviewCard";
import { AlertIcon, RefreshIcon } from "./Icons";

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

  async function fetchInfo(normalizedUrl: string) {
    setLoading(true);
    setFetchError(null);
    setVideo(null);
    setActiveUrl(normalizedUrl);
    setQualityFallbackNotice(null);

    const result = await getVideoInfo(normalizedUrl);
    setLoading(false);

    if (!result.ok) {
      setFetchError(result.message);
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

  function handleClear() {
    setUrlInput("");
    setActiveUrl(null);
    setVideo(null);
    setFetchError(null);
    setQualityFallbackNotice(null);
  }

  return (
    <div className="mx-auto flex min-h-[calc(100dvh-3px)] w-full max-w-lg flex-col px-4 py-6">
      <header className="mb-5">
        <div className="flex items-baseline justify-between gap-3">
          <h1 className="text-xl font-bold tracking-tight text-ink sm:text-2xl">
            TikTok Downloader Tanpa Watermark
          </h1>
        </div>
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
          disabled={loading}
        />

        {loading && <PreviewCardSkeleton />}

        {!loading && fetchError && (
          <div
            role="alert"
            aria-live="polite"
            className="rounded-card border border-error-border/60 bg-error-bg p-4"
          >
            <div className="flex items-start gap-2.5">
              <AlertIcon className="mt-0.5 h-5 w-5 shrink-0 text-error" />
              <div className="min-w-0 flex-1">
                <p className="text-sm font-medium leading-relaxed text-error">
                  {fetchError}
                </p>
                {activeUrl && (
                  <button
                    type="button"
                    onClick={() => void fetchInfo(activeUrl)}
                    className="mt-3 inline-flex min-h-11 items-center gap-2 rounded-control border border-error-border bg-surface px-3.5 text-sm font-medium text-error transition-colors hover:bg-error-bg"
                  >
                    <RefreshIcon className="h-4 w-4" />
                    <span>Coba lagi</span>
                  </button>
                )}
              </div>
            </div>
          </div>
        )}

        {!loading && !fetchError && video && (
          <PreviewCard
            video={video}
            format={format}
            selectedQuality={selectedQuality}
            qualityFallbackNotice={qualityFallbackNotice}
            onFormatChange={(nextFormat) => {
              setFormat(nextFormat);
              setQualityFallbackNotice(null);
            }}
            onQualityChange={(nextQuality) => {
              setSelectedQuality(nextQuality);
              setQualityFallbackNotice(null);
            }}
          />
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
              <span className="font-mono text-[11px]">tiktok.com/@akun/video</span>.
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
