"use client";

import { useState } from "react";
import { PLATFORM_CONFIG } from "@/lib/app-config";
import type { DownloadFormat, VideoQuality } from "@/lib/db";
import { formatDuration } from "@/lib/format";
import type { VideoInfo } from "@/types/video";
import { FormatSelector } from "./FormatSelector";
import { QualitySelector } from "./QualitySelector";
import { CloseIcon, ExpandIcon, PlayIcon, VideoIcon } from "./Icons";
import { MediaLightbox } from "./MediaLightbox";

interface PreviewCardProps {
  video: VideoInfo;
  format: DownloadFormat;
  selectedQuality: VideoQuality | null;
  qualityFallbackNotice?: string | null;
  onFormatChange: (format: DownloadFormat) => void;
  onQualityChange: (quality: VideoQuality) => void;
  disabled?: boolean;
  children?: React.ReactNode;
}

export { PreviewCardSkeleton } from "./PreviewCardSkeleton";

export function PreviewCard({
  video,
  format,
  selectedQuality,
  qualityFallbackNotice = null,
  onFormatChange,
  onQualityChange,
  disabled = false,
  children,
}: PreviewCardProps) {
  const [imgFailed, setImgFailed] = useState(false);
  const [isPlaying, setIsPlaying] = useState(false);
  const [isExpanded, setIsExpanded] = useState(false);
  const [videoError, setVideoError] = useState(false);

  const mp3Option = video.options.find((opt) => opt.format === "mp3");
  const canPreviewVideo = Boolean(video.previewVideoUrl);

  function handleTogglePreview() {
    setVideoError(false);
    setIsPlaying((prev) => !prev);
  }

  return (
    <section
      aria-label="Pratinjau video"
      className="rounded-card border border-border bg-surface p-4 shadow-[var(--shadow-preview)]"
    >
      <div className="flex gap-3">
        {canPreviewVideo ? (
          <button
            type="button"
            onClick={handleTogglePreview}
            aria-label={
              isPlaying ? "Tutup pratinjau video" : "Putar pratinjau video"
            }
            className="group relative h-[112px] w-[84px] shrink-0 overflow-hidden rounded-chip border border-border bg-surface-subtle transition-colors hover:border-accent"
          >
            {video.thumbnail && !imgFailed ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={video.thumbnail}
                alt={`Thumbnail video ${video.title}`}
                width={84}
                height={112}
                referrerPolicy="no-referrer"
                onError={() => setImgFailed(true)}
                className="h-full w-full object-cover"
              />
            ) : (
              <div className="flex h-full w-full items-center justify-center text-ink-muted">
                <VideoIcon className="h-6 w-6" />
              </div>
            )}
            {!isPlaying && (
              <span className="pointer-events-none absolute inset-0 flex items-center justify-center bg-black/25 transition-colors group-hover:bg-black/35">
                <span className="flex h-9 w-9 items-center justify-center rounded-full bg-black/60 text-white shadow-sm">
                  <PlayIcon className="ml-0.5 h-4 w-4" />
                </span>
              </span>
            )}
          </button>
        ) : (
          <div className="h-[112px] w-[84px] shrink-0 overflow-hidden rounded-chip border border-border bg-surface-subtle">
            {video.thumbnail && !imgFailed ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={video.thumbnail}
                alt={`Thumbnail video ${video.title}`}
                width={84}
                height={112}
                referrerPolicy="no-referrer"
                onError={() => setImgFailed(true)}
                className="h-full w-full object-cover"
              />
            ) : (
              <div className="flex h-full w-full items-center justify-center text-ink-muted">
                <VideoIcon className="h-6 w-6" />
              </div>
            )}
          </div>
        )}

        <div className="min-w-0 flex-1">
          <h2 className="line-clamp-2 text-sm font-semibold leading-snug text-ink">
            {video.title}
          </h2>
          <p className="mt-1 truncate text-xs font-medium text-ink-muted">
            {video.creatorName}
          </p>
          <div className="mt-2 flex flex-wrap items-center gap-2 text-xs text-ink-muted">
            <span className="inline-flex items-center rounded-chip bg-surface-subtle px-2 py-0.5 text-[11px] font-semibold text-ink">
              {PLATFORM_CONFIG[video.platform].label}
            </span>
            {video.durationSeconds > 0 && (
              <span className="inline-flex items-center rounded-chip bg-surface-subtle px-2 py-0.5 font-mono text-[11px] font-medium tabular-nums text-ink">
                {formatDuration(video.durationSeconds)}
              </span>
            )}
          </div>
        </div>
      </div>

      {isPlaying && !isExpanded && video.previewVideoUrl && (
        <div className="mt-3 rounded-control border border-border bg-surface-subtle/50 p-2.5">
          <div className="mb-2 flex items-center justify-between gap-2">
            <span className="text-xs font-semibold text-ink">
              Pratinjau video
            </span>
            <div className="flex items-center gap-1">
              {!videoError && (
                <button
                  type="button"
                  onClick={() => setIsExpanded(true)}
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
                  setIsPlaying(false);
                  setIsExpanded(false);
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
              src={video.previewVideoUrl}
              poster={video.thumbnail || undefined}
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
        open={isExpanded && Boolean(video.previewVideoUrl)}
        kind="video"
        src={video.previewVideoUrl ?? ""}
        poster={video.thumbnail || undefined}
        label={video.title}
        onClose={() => {
          setIsExpanded(false);
          setIsPlaying(false);
          setVideoError(false);
        }}
      />

      {video.notice && (
        <p className="mt-3 rounded-chip border border-warning-border/40 bg-warning-bg px-3 py-2 text-xs leading-relaxed text-warning">
          {video.notice}
        </p>
      )}

      <div className="mt-4 space-y-3 border-t border-border pt-4">
        {mp3Option && (
          <FormatSelector
            value={format}
            onChange={onFormatChange}
            mp3Available={Boolean(mp3Option.available)}
            disabled={disabled}
          />
        )}

        {format === "mp4" && (
          <QualitySelector
            options={video.options}
            selectedQuality={selectedQuality}
            onSelect={onQualityChange}
            disabled={disabled}
            platform={video.platform}
          />
        )}

        {qualityFallbackNotice && format === "mp4" && (
          <p
            role="status"
            aria-live="polite"
            className="rounded-chip border border-warning-border/40 bg-warning-bg px-3 py-2 text-xs leading-relaxed text-warning"
          >
            {qualityFallbackNotice}
          </p>
        )}

        {children}
      </div>
    </section>
  );
}
