"use client";

import { useEffect, useState } from "react";
import { ChevronLeftIcon, ChevronRightIcon, CloseIcon } from "./Icons";

interface MediaLightboxProps {
  open: boolean;
  kind: "photo" | "video";
  src: string;
  alt?: string;
  poster?: string;
  label?: string;
  onClose: () => void;
  onPrev?: () => void;
  onNext?: () => void;
}

export function MediaLightbox({
  open,
  kind,
  src,
  alt = "Pratinjau foto",
  poster,
  label,
  onClose,
  onPrev,
  onNext,
}: MediaLightboxProps) {
  const [failedSrc, setFailedSrc] = useState<string | null>(null);
  const videoError = failedSrc === src;

  useEffect(() => {
    if (!open) return;

    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        onClose();
      } else if (event.key === "ArrowLeft" && onPrev) {
        onPrev();
      } else if (event.key === "ArrowRight" && onNext) {
        onNext();
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [open, onClose, onPrev, onNext]);

  if (!open || !src) {
    return null;
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={label || (kind === "video" ? "Pratinjau video penuh" : "Pratinjau foto penuh")}
      className="fixed inset-0 z-50 flex flex-col bg-black/95 p-3 sm:p-6"
    >
      <div className="flex items-center justify-between gap-3">
        <span className="truncate text-xs font-medium text-white/85">
          {label || ""}
        </span>
        <button
          type="button"
          onClick={onClose}
          aria-label="Tutup pratinjau"
          className="inline-flex min-h-11 shrink-0 items-center gap-1.5 rounded-control bg-white/15 px-3.5 text-sm font-semibold text-white transition-colors hover:bg-white/25 active:bg-white/30"
        >
          <CloseIcon className="h-4 w-4" />
          <span>Tutup</span>
        </button>
      </div>

      <div
        onClick={(event) => {
          if (event.target === event.currentTarget) {
            onClose();
          }
        }}
        className="flex min-h-0 flex-1 items-center justify-center py-3"
      >
        {kind === "photo" ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={src}
            alt={alt}
            referrerPolicy="no-referrer"
            className="max-h-[82dvh] max-w-full rounded-control object-contain"
          />
        ) : videoError ? (
          <p className="max-w-sm rounded-control border border-warning-border/50 bg-warning-bg px-4 py-3 text-center text-xs leading-relaxed text-warning">
            Pratinjau tidak bisa diputar di browser ini. Video tetap bisa
            diunduh.
          </p>
        ) : (
          <video
            key={src}
            src={src}
            poster={poster}
            controls
            controlsList="nofullscreen"
            disablePictureInPicture
            playsInline
            autoPlay
            preload="metadata"
            onError={() => setFailedSrc(src)}
            className="max-h-[82dvh] max-w-full rounded-control bg-black object-contain"
          />
        )}
      </div>

      {(onPrev || onNext) && (
        <div className="flex items-center justify-center gap-3 pt-1">
          <button
            type="button"
            disabled={!onPrev}
            onClick={onPrev}
            className="inline-flex min-h-11 items-center gap-1 rounded-control bg-white/15 px-4 text-xs font-semibold text-white transition-colors hover:bg-white/25 disabled:opacity-40"
          >
            <ChevronLeftIcon className="h-4 w-4" />
            <span>Sebelumnya</span>
          </button>
          <button
            type="button"
            disabled={!onNext}
            onClick={onNext}
            className="inline-flex min-h-11 items-center gap-1 rounded-control bg-white/15 px-4 text-xs font-semibold text-white transition-colors hover:bg-white/25 disabled:opacity-40"
          >
            <span>Berikutnya</span>
            <ChevronRightIcon className="h-4 w-4" />
          </button>
        </div>
      )}
    </div>
  );
}
