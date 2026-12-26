"use client";

import dynamic from "next/dynamic";
import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import { getVideoInfo } from "@/app/actions";
import { useDownload, type StartDownloadParams } from "@/hooks/useDownload";
import { APP_NAME, type Platform } from "@/lib/app-config";
import type { DownloadFormat, DownloadRecord, VideoQuality } from "@/lib/db";
import { detectPlatformInput } from "@/lib/platforms";
import {
  loadPreferencesSafe,
  pickInitialQuality,
  savePreferencesSafe,
} from "@/lib/preferences";
import type { MediaSlide, VideoInfo, VideoOption } from "@/types/video";
import { ClipboardSuggestion } from "./ClipboardSuggestion";
import { DownloadButton } from "./DownloadButton";
import { ErrorMessage } from "./ErrorMessage";
import { CloseIcon, HistoryIcon } from "./Icons";
import { LinkInput } from "./LinkInput";
import { PreviewCardSkeleton } from "./PreviewCardSkeleton";
import { PwaInstallPrompt } from "./PwaInstallPrompt";
import { StashLogo } from "./StashLogo";
import { ThemeToggle } from "./ThemeToggle";

const PreviewCard = dynamic(
  () => import("./PreviewCard").then((mod) => mod.PreviewCard),
  { ssr: false, loading: () => <PreviewCardSkeleton /> }
);

const MediaSlideCard = dynamic(
  () => import("./MediaSlideCard").then((mod) => mod.MediaSlideCard),
  { ssr: false, loading: () => <PreviewCardSkeleton /> }
);

const HistoryList = dynamic(
  () => import("./HistoryList").then((mod) => mod.HistoryList),
  {
    ssr: false,
    loading: () => (
      <div className="rounded-card border border-border bg-surface px-4 py-3 text-xs text-ink-muted">
        Memuat riwayat...
      </div>
    ),
  }
);

export function DownloaderApp() {
  const [lastPlatform, setLastPlatform] = useState<Platform>("tiktok");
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
  const [historyOpen, setHistoryOpen] = useState(false);
  const [lastRedownload, setLastRedownload] = useState<DownloadRecord | null>(
    null
  );
  const shareHandledRef = useRef(false);

  useEffect(() => {
    if (!historyOpen) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setHistoryOpen(false);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [historyOpen]);

  const handleHistoryChange = useCallback(() => {
    setHistoryRefreshKey((prev) => prev + 1);
  }, []);

  const download = useDownload({ onHistoryChange: handleHistoryChange });

  useEffect(() => {
    let active = true;
    void loadPreferencesSafe().then((prefs) => {
      if (!active) return;
      setFormat(prefs.defaultFormat === "mp3" ? "mp3" : "mp4");
      setDefaultQuality(prefs.defaultQuality);
      setSelectedQuality(prefs.defaultQuality);
    });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (shareHandledRef.current || typeof window === "undefined") return;
    shareHandledRef.current = true;

    const params = new URLSearchParams(window.location.search);
    const sharedCandidate = params.get("url") || params.get("text") || "";
    if (!sharedCandidate.trim()) return;

    const detected = detectPlatformInput(sharedCandidate);
    window.history.replaceState({}, "", "/");
    if (!detected.ok) {
      let active = true;
      Promise.resolve().then(() => {
        if (!active) return;
        setUrlInput(sharedCandidate.trim());
        setActiveUrl(null);
        setVideo(null);
        setFetchError(detected.message);
      });
      return () => {
        active = false;
      };
    }

    let active = true;
    Promise.resolve().then(async () => {
      if (!active) return;
      setUrlInput(sharedCandidate.trim());
      setActiveUrl(detected.normalizedUrl);
      setLastPlatform(detected.platform);
      setLoading(true);
      setFetchError(null);
      setVideo(null);
      setQualityFallbackNotice(null);

      const [result, prefs] = await Promise.all([
        getVideoInfo(detected.normalizedUrl, detected.platform),
        loadPreferencesSafe(),
      ]);
      if (!active) return;
      setLoading(false);

      if (!result.ok) {
        setFetchError(result.message);
        return;
      }

      setVideo(result.data);
      if (result.data.platform === "tiktok" && result.data.slides.length === 0) {
        const picked = pickInitialQuality(
          prefs.defaultQuality,
          result.data.options
        );
        setSelectedQuality(picked.quality);
        setQualityFallbackNotice(picked.notice);
      } else if (result.data.platform === "x" && result.data.slides.length === 0) {
        const picked = pickInitialQuality("1080p", result.data.options);
        setFormat("mp4");
        setSelectedQuality(picked.quality);
        setQualityFallbackNotice(null);
      }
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

  async function fetchInfo(normalizedUrl: string, targetPlatform: Platform) {
    download.reset();
    setLoading(true);
    setFetchError(null);
    setVideo(null);
    setActiveUrl(normalizedUrl);
    setLastPlatform(targetPlatform);
    setQualityFallbackNotice(null);

    const result = await getVideoInfo(normalizedUrl, targetPlatform);
    setLoading(false);

    if (!result.ok) {
      setFetchError(result.message);
      if (result.code === "RATE_LIMITED") {
        download.setRateLimitCooldown(result.retryAfterSeconds ?? 30);
      }
      return;
    }

    setVideo(result.data);
    if (result.data.platform === "tiktok" && result.data.slides.length === 0) {
      const mp3Available = result.data.options.some(
        (opt) => opt.format === "mp3" && opt.available
      );
      if (format === "mp3" && !mp3Available) {
        setFormat("mp4");
      }

      const picked = pickInitialQuality(defaultQuality, result.data.options);
      setSelectedQuality(picked.quality);
      setQualityFallbackNotice(picked.notice);
    } else if (result.data.platform === "x" && result.data.slides.length === 0) {
      const picked = pickInitialQuality("1080p", result.data.options);
      setFormat("mp4");
      setSelectedQuality(picked.quality);
      setQualityFallbackNotice(null);
    }
  }

  function handleStartDownload() {
    if (!video) return;
    const option = findOption(video, format, selectedQuality);
    if (!option) return;

    void download.startDownload({
      platform: video.platform,
      mediaKind: video.kind,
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

  function buildSlideParams(info: VideoInfo, slide: MediaSlide): StartDownloadParams {
    return {
      platform: info.platform,
      mediaKind: info.kind,
      slideIndex: slide.index,
      sourceUrl: info.normalizedUrl,
      videoCode: info.videoCode,
      title: info.title,
      creatorName: info.creatorName,
      thumbnailUrl: slide.thumbnail,
      format: slide.format,
      quality: null,
      estimatedSizeBytes: slide.estimatedSizeBytes,
    };
  }

  function handleDownloadSlide(slide: MediaSlide) {
    if (!video) return;
    void download.startDownload(buildSlideParams(video, slide));
  }

  function handleDownloadAllSlides() {
    if (!video || video.slides.length === 0) return;
    const batch = video.slides.map((slide) => buildSlideParams(video, slide));
    void download.startBatchDownload(batch);
  }

  function handleDownloadSlideAudio() {
    if (!video) return;
    const mp3Option = video.options.find(
      (opt) => opt.format === "mp3" && opt.available
    );
    if (!mp3Option) return;
    void download.startDownload({
      platform: video.platform,
      mediaKind: video.kind,
      sourceUrl: video.normalizedUrl,
      videoCode: video.videoCode,
      title: `${video.title} (Audio)`,
      creatorName: video.creatorName,
      thumbnailUrl: video.thumbnail,
      format: "mp3",
      quality: null,
      estimatedSizeBytes: mp3Option.estimatedSizeBytes,
    });
  }

  function handleRedownload(item: DownloadRecord) {
    const itemPlatform: Platform =
      item.platform === "instagram"
        ? "instagram"
        : item.platform === "x"
          ? "x"
          : "tiktok";
    setLastRedownload(item);
    setLastPlatform(itemPlatform);
    setUrlInput(item.sourceUrl);
    setActiveUrl(item.sourceUrl);
    setFetchError(null);

    void download.startDownload({
      platform: itemPlatform,
      mediaKind: item.mediaKind,
      slideIndex: item.slideIndex ?? null,
      sourceUrl: item.sourceUrl,
      videoCode: item.videoCode,
      title: item.title,
      creatorName: item.creatorName,
      thumbnailUrl: item.thumbnailUrl,
      format: item.format,
      quality: item.format === "mp4" ? item.quality : null,
      estimatedSizeBytes: item.fileSizeBytes > 0 ? item.fileSizeBytes : null,
    });
  }

  function handleFormatChange(nextFormat: DownloadFormat) {
    setFormat(nextFormat);
    if (nextFormat === "mp4" && video) {
      const picked = pickInitialQuality(defaultQuality, video.options);
      setSelectedQuality(picked.quality);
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
  const isQualityPickerVideo = Boolean(
    video &&
      video.slides.length === 0 &&
      (video.platform === "tiktok" || video.platform === "x")
  );

  return (
    <div className="mx-auto flex min-h-dvh w-full max-w-lg flex-col px-4 py-6">
      <header className="mb-5">
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <StashLogo className="h-8 w-8 shrink-0 rounded-lg border border-border/50" />
            <h1 className="text-xl font-bold tracking-tight text-ink">
              {APP_NAME}
            </h1>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setHistoryOpen(true)}
              aria-label="Buka riwayat unduhan"
              title="Riwayat"
              className="inline-flex min-h-11 min-w-11 items-center justify-center rounded-control border border-border-strong bg-surface text-ink transition-colors hover:bg-surface-subtle active:bg-border/50"
            >
              <HistoryIcon className="h-4 w-4" />
            </button>
            <ThemeToggle />
          </div>
        </div>
        <p className="mt-2 text-sm text-ink-muted">
          Simpan video & foto TikTok, Instagram, dan X.
        </p>
      </header>

      <main className="flex-1 space-y-4">
        <PwaInstallPrompt />

        <ClipboardSuggestion
          currentInput={urlInput}
          onAccept={(normalizedUrl, rawUrl, detectedPlatform) => {
            setUrlInput(rawUrl);
            void fetchInfo(normalizedUrl, detectedPlatform);
          }}
        />

        <LinkInput
          value={urlInput}
          onChange={setUrlInput}
          onValidLink={(normalizedUrl, _rawUrl, detectedPlatform) => {
            void fetchInfo(normalizedUrl, detectedPlatform);
          }}
          onClear={handleClear}
          disabled={loading || download.status === "downloading"}
        />

        {loading && <PreviewCardSkeleton />}

        {!loading && fetchError && (
          <ErrorMessage
            message={fetchError}
            onRetry={
              activeUrl
                ? () => void fetchInfo(activeUrl, lastPlatform)
                : undefined
            }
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

        {!loading && !fetchError && video && isQualityPickerVideo && (
          <PreviewCard
            key={`${video.platform}-${video.videoCode}`}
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

        {!loading && !fetchError && video && !isQualityPickerVideo && (
          <MediaSlideCard
            key={`${video.platform}-${video.videoCode}`}
            media={video}
            status={download.status}
            activeSlideIndex={download.activeSlideIndex}
            downloadedSlides={download.downloadedSlides}
            batchProgress={download.batchProgress}
            cooldownSeconds={download.cooldownSeconds}
            errorMessage={download.errorMessage}
            onDownloadSlide={handleDownloadSlide}
            onDownloadAll={handleDownloadAllSlides}
            onDownloadAudio={handleDownloadSlideAudio}
            onCancel={download.cancel}
            onResetForNew={handleClear}
          />
        )}

      </main>

      {historyOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Riwayat unduhan"
          onClick={(event) => {
            if (event.target === event.currentTarget) {
              setHistoryOpen(false);
            }
          }}
          className="fixed inset-0 z-40 flex items-end justify-center bg-black/55 sm:items-center sm:p-4"
        >
          <div className="flex max-h-[85dvh] w-full max-w-lg flex-col rounded-t-card border border-border bg-ground shadow-[var(--shadow-preview)] sm:rounded-card">
            <div className="flex items-center justify-between gap-3 border-b border-border px-4 py-3">
              <h2 className="text-sm font-bold text-ink">Riwayat</h2>
              <button
                type="button"
                onClick={() => setHistoryOpen(false)}
                aria-label="Tutup riwayat"
                className="inline-flex min-h-11 items-center gap-1 rounded-control px-2.5 text-xs font-semibold text-ink-muted transition-colors hover:bg-surface-subtle hover:text-ink"
              >
                <CloseIcon className="h-4 w-4" />
                <span>Tutup</span>
              </button>
            </div>
            <div className="flex-1 overflow-y-auto p-4">
              <HistoryList
                hideHeading
                refreshKey={historyRefreshKey}
                downloading={download.status === "downloading"}
                onRedownload={(item) => {
                  setHistoryOpen(false);
                  handleRedownload(item);
                }}
              />
            </div>
          </div>
        </div>
      )}

      <footer className="mt-8 flex items-center justify-between gap-3 border-t border-border pt-4 text-xs text-ink-muted">
        <span>Disimpan lokal di perangkat</span>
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
