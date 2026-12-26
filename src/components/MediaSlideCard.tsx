"use client";

import { useState } from "react";
import type { BatchProgress, DownloadUiState } from "@/hooks/useDownload";
import { PLATFORM_CONFIG } from "@/lib/app-config";
import { formatDuration } from "@/lib/format";
import type { MediaSlide, VideoInfo } from "@/types/video";
import { ErrorMessage } from "./ErrorMessage";
import {
  AudioIcon,
  CheckIcon,
  CloseIcon,
  DownloadIcon,
  ExpandIcon,
  ImageIcon,
  LayersIcon,
  PlayIcon,
  VideoIcon,
} from "./Icons";
import { MediaLightbox } from "./MediaLightbox";

interface MediaSlideCardProps {
  media: VideoInfo;
  status: DownloadUiState;
  activeSlideIndex: number | null;
  downloadedSlides: Record<number, boolean>;
  batchProgress: BatchProgress | null;
  cooldownSeconds: number;
  errorMessage: string | null;
  onDownloadSlide: (slide: MediaSlide) => void;
  onDownloadAll: () => void;
  onDownloadAudio?: () => void;
  onCancel: () => void;
  onResetForNew: () => void;
}

function kindLabel(media: VideoInfo): string {
  if (media.kind === "story") return "Story";
  if (media.kind === "carousel") return `${media.slides.length} slide`;
  if (media.kind === "photo") return "Foto";
  return "Video";
}

function SlideThumbnail({
  src,
  alt,
  type,
  compact = false,
  onPlayPreview,
  onPreviewPhoto,
}: {
  src: string;
  alt: string;
  type: "video" | "photo";
  compact?: boolean;
  onPlayPreview?: () => void;
  onPreviewPhoto?: () => void;
}) {
  const [failed, setFailed] = useState(false);
  const frameClass = `relative w-full overflow-hidden rounded-chip border border-border bg-surface-subtle ${
    compact ? "aspect-[4/5]" : "aspect-[4/5] max-w-[140px]"
  }`;

  const content =
    src && !failed ? (
      // eslint-disable-next-line @next/next/no-img-element
      <img
        src={src}
        alt={alt}
        loading="lazy"
        referrerPolicy="no-referrer"
        onError={() => setFailed(true)}
        className="h-full w-full object-cover"
      />
    ) : (
      <div className="flex h-full w-full items-center justify-center text-ink-muted">
        {type === "video" ? (
          <VideoIcon className="h-6 w-6" />
        ) : (
          <ImageIcon className="h-6 w-6" />
        )}
      </div>
    );

  if (onPlayPreview) {
    return (
      <button
        type="button"
        onClick={onPlayPreview}
        aria-label="Putar pratinjau video"
        className={`group ${frameClass} transition-colors hover:border-accent`}
      >
        {content}
        <span className="pointer-events-none absolute inset-0 flex items-center justify-center bg-black/25 transition-colors group-hover:bg-black/35">
          <span className="flex h-9 w-9 items-center justify-center rounded-full bg-black/60 text-white shadow-sm">
            <PlayIcon className="ml-0.5 h-4 w-4" />
          </span>
        </span>
      </button>
    );
  }

  if (onPreviewPhoto && src && !failed) {
    return (
      <button
        type="button"
        onClick={onPreviewPhoto}
        aria-label="Perbesar foto"
        className={`group ${frameClass} transition-colors hover:border-accent`}
      >
        {content}
        <span className="pointer-events-none absolute right-1.5 bottom-1.5 flex h-7 w-7 items-center justify-center rounded-full bg-black/55 text-white shadow-sm transition-colors group-hover:bg-black/75">
          <ExpandIcon className="h-3.5 w-3.5" />
        </span>
      </button>
    );
  }

  return <div className={frameClass}>{content}</div>;
}

export function MediaSlideCard({
  media,
  status,
  activeSlideIndex,
  downloadedSlides,
  batchProgress,
  cooldownSeconds,
  errorMessage,
  onDownloadSlide,
  onDownloadAll,
  onDownloadAudio,
  onCancel,
  onResetForNew,
}: MediaSlideCardProps) {
  const [previewSlide, setPreviewSlide] = useState<MediaSlide | null>(null);
  const [videoExpanded, setVideoExpanded] = useState(false);
  const [photoLightboxIndex, setPhotoLightboxIndex] = useState<number | null>(
    null
  );
  const [videoError, setVideoError] = useState(false);

  const isDownloading = status === "downloading";
  const isBatchRunning = Boolean(batchProgress);
  const mp3Option = media.options.find(
    (opt) => opt.format === "mp3" && opt.available
  );
  const isSingle = media.slides.length === 1;
  const singleSlide = isSingle ? media.slides[0] : null;
  const platformLabel = PLATFORM_CONFIG[media.platform].label;

  const photoSlides = media.slides.filter(
    (slide) => slide.type === "photo" && Boolean(slide.thumbnail)
  );
  const activePhotoSlide =
    photoLightboxIndex !== null ? photoSlides[photoLightboxIndex] ?? null : null;

  function openSlidePreview(slide: MediaSlide) {
    setVideoError(false);
    setVideoExpanded(false);
    setPreviewSlide((prev) => (prev?.index === slide.index ? null : slide));
  }

  function openPhotoPreview(slide: MediaSlide) {
    const idx = photoSlides.findIndex((item) => item.index === slide.index);
    if (idx >= 0) {
      setPhotoLightboxIndex(idx);
    }
  }

  return (
    <section
      aria-label={`Pratinjau ${platformLabel}`}
      className="rounded-card border border-border bg-surface p-4 shadow-[var(--shadow-preview)]"
    >
      <div className="flex gap-3">
        {isSingle && singleSlide && (
          <div className="w-[88px] shrink-0">
            <SlideThumbnail
              src={singleSlide.thumbnail}
              alt={`Thumbnail ${media.title}`}
              type={singleSlide.type}
              onPlayPreview={
                singleSlide.previewVideoUrl
                  ? () => openSlidePreview(singleSlide)
                  : undefined
              }
              onPreviewPhoto={
                singleSlide.type === "photo" && singleSlide.thumbnail
                  ? () => openPhotoPreview(singleSlide)
                  : undefined
              }
            />
          </div>
        )}

        <div className="min-w-0 flex-1">
          <h2 className="line-clamp-2 text-sm font-semibold leading-snug text-ink">
            {media.title}
          </h2>
          <p className="mt-1 truncate text-xs font-medium text-ink-muted">
            {media.creatorName}
          </p>
          <div className="mt-2 flex flex-wrap items-center gap-2 text-xs text-ink-muted">
            <span className="inline-flex items-center gap-1 rounded-chip bg-surface-subtle px-2 py-0.5 text-[11px] font-semibold text-ink">
              {media.slides.length > 1 ? (
                <LayersIcon className="h-3 w-3" />
              ) : singleSlide?.type === "video" ? (
                <VideoIcon className="h-3 w-3" />
              ) : (
                <ImageIcon className="h-3 w-3" />
              )}
              <span>
                {platformLabel} · {kindLabel(media)}
              </span>
            </span>
            {media.durationSeconds > 0 && (
              <span className="rounded-chip bg-surface-subtle px-2 py-0.5 font-mono text-[11px] font-medium tabular-nums text-ink">
                {formatDuration(media.durationSeconds)}
              </span>
            )}
          </div>
        </div>
      </div>

      {previewSlide?.previewVideoUrl && !videoExpanded && (
        <div className="mt-3 rounded-control border border-border bg-surface-subtle/50 p-2.5">
          <div className="mb-2 flex items-center justify-between gap-2">
            <span className="text-xs font-semibold text-ink">
              Pratinjau · {previewSlide.label}
            </span>
            <div className="flex items-center gap-1">
              {!videoError && (
                <button
                  type="button"
                  onClick={() => setVideoExpanded(true)}
                  aria-label="Perbesar pratinjau video"
                  className="inline-flex min-h-11 items-center gap-1 rounded-control px-2.5 text-xs font-medium text-ink transition-colors hover:bg-surface"
                >
                  <ExpandIcon className="h-3.5 w-3.5" />
                  <span>Perbesar</span>
                </button>
              )}
              <button
                type="button"
                onClick={() => {
                  setPreviewSlide(null);
                  setVideoExpanded(false);
                  setVideoError(false);
                }}
                className="inline-flex min-h-11 items-center gap-1 rounded-control px-2.5 text-xs font-medium text-ink-muted transition-colors hover:bg-surface hover:text-ink"
              >
                <CloseIcon className="h-3.5 w-3.5" />
                <span>Tutup</span>
              </button>
            </div>
          </div>
          {videoError ? (
            <p className="rounded-chip border border-warning-border/40 bg-warning-bg px-3 py-2 text-xs leading-relaxed text-warning">
              Pratinjau tidak bisa diputar di browser ini. Video tetap bisa
              diunduh.
            </p>
          ) : (
            <video
              key={previewSlide.previewVideoUrl}
              src={previewSlide.previewVideoUrl}
              poster={previewSlide.thumbnail || undefined}
              controls
              controlsList="nofullscreen"
              disablePictureInPicture
              playsInline
              autoPlay
              preload="metadata"
              onError={() => setVideoError(true)}
              className="max-h-[360px] w-full rounded-control bg-black object-contain"
            />
          )}
        </div>
      )}

      <MediaLightbox
        open={videoExpanded && Boolean(previewSlide?.previewVideoUrl)}
        kind="video"
        src={previewSlide?.previewVideoUrl ?? ""}
        poster={previewSlide?.thumbnail || undefined}
        label={previewSlide ? `${previewSlide.label}` : undefined}
        onClose={() => {
          setVideoExpanded(false);
          setPreviewSlide(null);
          setVideoError(false);
        }}
      />

      <MediaLightbox
        open={Boolean(activePhotoSlide)}
        kind="photo"
        src={activePhotoSlide?.thumbnail ?? ""}
        alt={activePhotoSlide ? `${media.title} slide ${activePhotoSlide.index}` : undefined}
        label={
          photoSlides.length > 1 && photoLightboxIndex !== null
            ? `Foto ${photoLightboxIndex + 1} / ${photoSlides.length}`
            : activePhotoSlide?.label || "Foto"
        }
        onClose={() => setPhotoLightboxIndex(null)}
        onPrev={
          photoSlides.length > 1 && photoLightboxIndex !== null && photoLightboxIndex > 0
            ? () => setPhotoLightboxIndex((prev) => (prev !== null && prev > 0 ? prev - 1 : prev))
            : undefined
        }
        onNext={
          photoSlides.length > 1 &&
          photoLightboxIndex !== null &&
          photoLightboxIndex < photoSlides.length - 1
            ? () =>
                setPhotoLightboxIndex((prev) =>
                  prev !== null && prev < photoSlides.length - 1 ? prev + 1 : prev
                )
            : undefined
        }
      />

      {media.notice && (
        <p className="mt-3 rounded-chip border border-warning-border/40 bg-warning-bg px-3 py-2 text-xs leading-relaxed text-warning">
          {media.notice}
        </p>
      )}

      {status === "error" && errorMessage && (
        <div className="mt-3">
          <ErrorMessage message={errorMessage} />
        </div>
      )}

      <div className="mt-4 space-y-3 border-t border-border pt-4">
        {isSingle && singleSlide && (
          <div className="space-y-2.5">
            {isDownloading ? (
              <div className="flex gap-2">
                <button
                  type="button"
                  disabled
                  className="inline-flex min-h-12 flex-1 items-center justify-center rounded-control bg-accent-hover px-4 text-sm font-semibold text-surface"
                >
                  Mengunduh...
                </button>
                <button
                  type="button"
                  onClick={onCancel}
                  className="inline-flex min-h-12 items-center justify-center gap-1.5 rounded-control border border-border-strong bg-surface px-4 text-sm font-medium text-ink hover:bg-surface-subtle"
                >
                  <CloseIcon className="h-4 w-4" />
                  <span>Batalkan</span>
                </button>
              </div>
            ) : (
              <button
                type="button"
                disabled={cooldownSeconds > 0}
                onClick={() => onDownloadSlide(singleSlide)}
                className="inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-control bg-accent px-5 text-sm font-semibold text-surface transition-colors hover:bg-accent-hover active:bg-accent-active disabled:opacity-60"
              >
                <DownloadIcon className="h-4 w-4" />
                <span>
                  {cooldownSeconds > 0
                    ? `Tunggu ${cooldownSeconds} detik`
                    : singleSlide.format === "mp4"
                      ? "Unduh Video MP4"
                      : "Unduh Foto JPG"}
                </span>
              </button>
            )}

            {status === "done" && (
              <div className="flex flex-wrap items-center justify-between gap-2 rounded-chip border border-success-border/40 bg-success-bg px-3 py-2 text-xs text-success">
                <span className="inline-flex items-center gap-1.5 font-medium">
                  <CheckIcon className="h-4 w-4" />
                  <span>Berhasil diunduh.</span>
                </span>
                <button
                  type="button"
                  onClick={onResetForNew}
                  className="inline-flex min-h-11 items-center px-2 font-semibold underline underline-offset-4"
                >
                  Unduh link lain
                </button>
              </div>
            )}
          </div>
        )}

        {media.slides.length > 1 && (
          <>
            <div className="flex flex-col gap-2 sm:flex-row">
              {isBatchRunning ? (
                <>
                  <button
                    type="button"
                    disabled
                    className="inline-flex min-h-12 flex-1 items-center justify-center rounded-control bg-accent-hover px-4 text-sm font-semibold text-surface"
                  >
                    Mengunduh {batchProgress?.current}/{batchProgress?.total}...
                  </button>
                  <button
                    type="button"
                    onClick={onCancel}
                    className="inline-flex min-h-12 items-center justify-center gap-1.5 rounded-control border border-border-strong bg-surface px-4 text-sm font-medium text-ink hover:bg-surface-subtle"
                  >
                    <CloseIcon className="h-4 w-4" />
                    <span>Batalkan</span>
                  </button>
                </>
              ) : (
                <button
                  type="button"
                  disabled={isDownloading || cooldownSeconds > 0}
                  onClick={onDownloadAll}
                  className="inline-flex min-h-12 flex-1 items-center justify-center gap-2 rounded-control bg-accent px-5 text-sm font-semibold text-surface transition-colors hover:bg-accent-hover active:bg-accent-active disabled:opacity-60"
                >
                  <DownloadIcon className="h-4 w-4" />
                  <span>
                    {cooldownSeconds > 0
                      ? `Tunggu ${cooldownSeconds} detik`
                      : `Unduh Semua (${media.slides.length} file)`}
                  </span>
                </button>
              )}

              {mp3Option && onDownloadAudio && (
                <button
                  type="button"
                  disabled={isDownloading || isBatchRunning || cooldownSeconds > 0}
                  onClick={onDownloadAudio}
                  className="inline-flex min-h-12 items-center justify-center gap-2 rounded-control border border-border-strong bg-surface px-4 text-sm font-semibold text-ink transition-colors hover:bg-surface-subtle disabled:opacity-60"
                >
                  <AudioIcon className="h-4 w-4" />
                  <span>Audio MP3</span>
                </button>
              )}
            </div>

            {status === "done" && !isBatchRunning && (
              <div className="flex flex-wrap items-center justify-between gap-2 rounded-chip border border-success-border/40 bg-success-bg px-3 py-2 text-xs text-success">
                <span className="inline-flex items-center gap-1.5 font-medium">
                  <CheckIcon className="h-4 w-4" />
                  <span>Unduhan selesai disimpan.</span>
                </span>
                <button
                  type="button"
                  onClick={onResetForNew}
                  className="inline-flex min-h-11 items-center px-2 font-semibold underline underline-offset-4"
                >
                  Unduh link lain
                </button>
              </div>
            )}

            <ul className="grid grid-cols-2 gap-3">
              {media.slides.map((slide) => {
                const isSlideActive =
                  isDownloading && activeSlideIndex === slide.index;
                const isSlideDone = Boolean(downloadedSlides[slide.index]);

                return (
                  <li
                    key={slide.index}
                    className="flex flex-col rounded-card border border-border bg-surface-subtle/40 p-2"
                  >
                    <SlideThumbnail
                      src={slide.thumbnail}
                      alt={`${media.title} slide ${slide.index}`}
                      type={slide.type}
                      compact
                      onPlayPreview={
                        slide.previewVideoUrl
                          ? () => openSlidePreview(slide)
                          : undefined
                      }
                      onPreviewPhoto={
                        slide.type === "photo" && slide.thumbnail
                          ? () => openPhotoPreview(slide)
                          : undefined
                      }
                    />

                    <div className="mt-2 flex items-center justify-between gap-1 text-[11px] font-medium text-ink-muted">
                      <span className="font-mono tabular-nums text-ink">
                        {slide.index} · {slide.type === "video" ? "Video" : "Foto"}
                      </span>
                      <span className="font-mono uppercase">
                        {slide.format}
                      </span>
                    </div>

                    <button
                      type="button"
                      disabled={isDownloading || cooldownSeconds > 0}
                      onClick={() => onDownloadSlide(slide)}
                      className={`mt-2 inline-flex min-h-11 w-full items-center justify-center gap-1.5 rounded-control border px-2 text-xs font-semibold transition-colors disabled:opacity-60 ${
                        isSlideDone
                          ? "border-success-border/50 bg-success-bg text-success hover:bg-success-bg"
                          : "border-border-strong bg-surface text-ink hover:bg-surface-subtle"
                      }`}
                    >
                      {isSlideActive ? (
                        <span>Mengunduh...</span>
                      ) : isSlideDone ? (
                        <>
                          <CheckIcon className="h-3.5 w-3.5" />
                          <span>Selesai</span>
                        </>
                      ) : (
                        <>
                          <DownloadIcon className="h-3.5 w-3.5" />
                          <span>Unduh</span>
                        </>
                      )}
                    </button>
                  </li>
                );
              })}
            </ul>
          </>
        )}

        {isSingle && mp3Option && onDownloadAudio && (
          <button
            type="button"
            disabled={isDownloading || cooldownSeconds > 0}
            onClick={onDownloadAudio}
            className="inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-control border border-border-strong bg-surface px-4 text-xs font-semibold text-ink transition-colors hover:bg-surface-subtle disabled:opacity-60"
          >
            <AudioIcon className="h-4 w-4" />
            <span>Unduh Audio MP3</span>
          </button>
        )}
      </div>
    </section>
  );
}
