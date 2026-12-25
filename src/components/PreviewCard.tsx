"use client";

import { useState } from "react";
import { PLATFORM_CONFIG } from "@/lib/app-config";
import type { DownloadFormat, VideoQuality } from "@/lib/db";
import { formatDuration, formatFileSize } from "@/lib/format";
import type { VideoInfo } from "@/types/video";
import { FormatSelector } from "./FormatSelector";
import { QualitySelector } from "./QualitySelector";
import { VideoIcon } from "./Icons";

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

  const mp3Option = video.options.find((opt) => opt.format === "mp3");
  const mp4Option = video.options.find(
    (opt) => opt.format === "mp4" && opt.quality === selectedQuality
  );
  const activeOption = format === "mp3" ? mp3Option : mp4Option;

  const summarySize = activeOption?.estimatedSizeBytes
    ? formatFileSize(activeOption.estimatedSizeBytes)
    : "ukuran menyesuaikan sumber";

  const summaryText =
    format === "mp3"
      ? `MP3 Audio, ${summarySize}`
      : `MP4 ${selectedQuality ?? "-"}, ${summarySize}`;

  return (
    <section
      aria-label="Pratinjau video"
      className="rounded-card border border-border bg-surface p-4 shadow-[var(--shadow-preview)]"
    >
      <div className="flex gap-3">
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
            <span className="font-mono text-[11px] text-ink-muted">
              {video.videoCode}
            </span>
          </div>
        </div>
      </div>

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

        {video.platform === "tiktok" && format === "mp4" && selectedQuality === "1080p" && (
          <p className="rounded-chip border border-border bg-surface-subtle px-3 py-2 text-xs leading-relaxed text-ink-muted">
            Catatan: 1080p dari TikTok sering memakai format HEVC. Jika Windows
            Media Player tidak bisa memutar, buka lewat VLC/Chrome atau pilih
            720p.
          </p>
        )}

        <div className="flex items-center justify-between gap-2 rounded-chip bg-surface-subtle px-3 py-2 text-xs">
          <span className="font-medium text-ink-muted">Pilihan unduhan</span>
          <span className="font-mono font-medium tabular-nums text-ink">
            {summaryText}
          </span>
        </div>

        {children}
      </div>
    </section>
  );
}
