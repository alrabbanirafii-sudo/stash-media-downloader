"use client";

import type { Platform } from "@/lib/app-config";
import type { VideoQuality } from "@/lib/db";
import { formatFileSize } from "@/lib/format";
import type { VideoOption } from "@/types/video";

interface QualitySelectorProps {
  options: VideoOption[];
  selectedQuality: VideoQuality | null;
  onSelect: (quality: VideoQuality) => void;
  disabled?: boolean;
  platform?: Platform;
}

const ORDERED_QUALITIES: readonly VideoQuality[] = [
  "360p",
  "540p",
  "720p",
  "1080p",
];

export function QualitySelector({
  options,
  selectedQuality,
  onSelect,
  disabled = false,
  platform = "tiktok",
}: QualitySelectorProps) {
  const byQuality = new Map<VideoQuality, VideoOption>();
  for (const option of options) {
    if (option.format === "mp4" && option.quality) {
      byQuality.set(option.quality, option);
    }
  }

  const visibleQualities = ORDERED_QUALITIES.filter((q) => byQuality.has(q));
  const renderedQualities =
    visibleQualities.length > 0 ? visibleQualities : ORDERED_QUALITIES;

  return (
    <fieldset disabled={disabled} className="space-y-1.5">
      <legend className="text-xs font-semibold text-ink-muted">
        Kualitas video
      </legend>
      <div
        role="radiogroup"
        aria-label="Pilih kualitas video MP4"
        className="grid grid-cols-2 gap-2"
      >
        {renderedQualities.map((quality) => {
          const option = byQuality.get(quality);
          const available = Boolean(option?.available);
          const isSelected = available && selectedQuality === quality;
          const sizeLabel =
            available && option?.estimatedSizeBytes
              ? formatFileSize(option.estimatedSizeBytes)
              : null;
          const reason =
            option?.unavailableReason || "Tidak tersedia untuk video ini";

          return (
            <button
              key={quality}
              type="button"
              role="radio"
              aria-checked={isSelected}
              disabled={!available || disabled}
              onClick={() => onSelect(quality)}
              className={`flex min-h-14 flex-col items-start justify-center rounded-control border px-3 py-2 text-left transition-colors ${
                !available
                  ? "border-border bg-surface-subtle/70 text-ink-muted"
                  : isSelected
                    ? "border-2 border-accent bg-accent-soft text-accent-hover"
                    : "border-border-strong bg-surface text-ink hover:bg-surface-subtle/60"
              }`}
            >
              <div className="flex w-full items-center justify-between gap-1.5">
                <span className="text-sm font-semibold">
                  {option?.label ? option.label.replace(/^MP4\s+/i, "") : quality}
                </span>
                {sizeLabel && (
                  <span className="font-mono text-xs tabular-nums">
                    {sizeLabel}
                  </span>
                )}
              </div>
              {available ? (
                <span className="mt-0.5 text-[11px] font-medium">
                  {quality === "720p"
                    ? isSelected
                      ? "Dipilih, H.264"
                      : "Semua perangkat"
                    : quality === "1080p"
                      ? platform === "x"
                        ? isSelected
                          ? "Dipilih, HD (H.264)"
                          : "HD (H.264)"
                        : isSelected
                          ? "Dipilih, HD (HEVC)"
                          : "HD (bisa HEVC)"
                      : isSelected
                        ? "Dipilih"
                        : platform === "x"
                          ? "Hemat kuota"
                          : "Tanpa watermark"}
                </span>
              ) : (
                <span className="mt-0.5 text-[11px] leading-tight text-ink-muted">
                  {reason}
                </span>
              )}
            </button>
          );
        })}
      </div>
    </fieldset>
  );
}
