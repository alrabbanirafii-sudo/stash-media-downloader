"use client";

import type { DownloadFormat } from "@/lib/db";
import { AudioIcon, VideoIcon } from "./Icons";

interface FormatSelectorProps {
  value: DownloadFormat;
  onChange: (format: DownloadFormat) => void;
  mp3Available?: boolean;
  disabled?: boolean;
}

export function FormatSelector({
  value,
  onChange,
  mp3Available = true,
  disabled = false,
}: FormatSelectorProps) {
  return (
    <fieldset disabled={disabled} className="space-y-1.5">
      <legend className="text-xs font-semibold text-ink-muted">Format</legend>
      <div
        role="radiogroup"
        aria-label="Pilih format unduhan"
        className="grid grid-cols-2 gap-1 rounded-control bg-surface-subtle p-1"
      >
        <button
          type="button"
          role="radio"
          aria-checked={value === "mp4"}
          onClick={() => onChange("mp4")}
          className={`flex min-h-11 items-center justify-center gap-2 rounded-chip px-3 text-sm font-semibold transition-colors ${
            value === "mp4"
              ? "border border-border-strong bg-surface text-ink"
              : "border border-transparent text-ink-muted hover:text-ink"
          }`}
        >
          <VideoIcon className="h-4 w-4 shrink-0" />
          <span>MP4 Video</span>
        </button>

        <button
          type="button"
          role="radio"
          aria-checked={value === "mp3"}
          disabled={!mp3Available}
          onClick={() => onChange("mp3")}
          className={`flex min-h-11 items-center justify-center gap-2 rounded-chip px-3 text-sm font-semibold transition-colors disabled:opacity-60 ${
            value === "mp3"
              ? "border border-border-strong bg-surface text-ink"
              : "border border-transparent text-ink-muted hover:text-ink"
          }`}
        >
          <AudioIcon className="h-4 w-4 shrink-0" />
          <span>MP3 Audio</span>
        </button>
      </div>
    </fieldset>
  );
}
