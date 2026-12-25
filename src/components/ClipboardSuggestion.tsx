"use client";

import { useEffect, useState } from "react";
import { PLATFORM_CONFIG, type Platform } from "@/lib/app-config";
import { detectPlatformInput } from "@/lib/platforms";
import { ClipboardIcon, CloseIcon } from "./Icons";

interface ClipboardSuggestionProps {
  activePlatform: Platform;
  currentInput: string;
  onAccept: (
    normalizedUrl: string,
    rawUrl: string,
    detectedPlatform: Platform
  ) => void;
}

export function ClipboardSuggestion({
  activePlatform,
  currentInput,
  onAccept,
}: ClipboardSuggestionProps) {
  const [suggested, setSuggested] = useState<{
    raw: string;
    normalized: string;
    platform: Platform;
  } | null>(null);
  const [dismissed, setDismissed] = useState(false);

  useEffect(() => {
    let active = true;

    async function checkClipboardSilently() {
      if (
        typeof navigator === "undefined" ||
        !navigator.clipboard ||
        typeof navigator.clipboard.readText !== "function"
      ) {
        return;
      }

      // Periksa izin terlebih dahulu agar tidak memunculkan pop-up izin tanpa diminta.
      if (navigator.permissions && typeof navigator.permissions.query === "function") {
        try {
          const status = await navigator.permissions.query({
            name: "clipboard-read" as PermissionName,
          });
          if (status.state !== "granted") {
            return;
          }
        } catch {
          return;
        }
      } else {
        return;
      }

      try {
        const text = (await navigator.clipboard.readText()).trim();
        if (!active || !text) return;
        const detected = detectPlatformInput(text, activePlatform);
        if (!detected.ok) return;
        // Hanya sarankan otomatis untuk URL penuh, bukan @username polos dari clipboard.
        if (!/https?:\/\//i.test(text)) return;
        setSuggested({
          raw: text,
          normalized: detected.normalizedUrl,
          platform: detected.platform,
        });
      } catch {
        // Diamkan bila browser menolak akses atau clipboard tidak tersedia.
      }
    }

    void checkClipboardSilently();
    return () => {
      active = false;
    };
  }, [activePlatform]);

  if (
    dismissed ||
    !suggested ||
    currentInput.trim() === suggested.raw ||
    currentInput.trim() === suggested.normalized
  ) {
    return null;
  }

  return (
    <div
      role="region"
      aria-label="Saran tempel link"
      className="flex flex-col gap-2.5 rounded-card border border-accent/40 bg-accent-soft p-3.5 sm:flex-row sm:items-center sm:justify-between"
    >
      <div className="min-w-0 flex-1">
        <p className="text-xs font-semibold text-accent-hover">
          Tempel link {PLATFORM_CONFIG[suggested.platform].label} yang disalin?
        </p>
        <p className="mt-0.5 truncate font-mono text-[11px] text-accent-hover/90">
          {suggested.normalized}
        </p>
      </div>

      <div className="flex items-center gap-2">
        <button
          type="button"
          onClick={() => {
            setDismissed(true);
            onAccept(suggested.normalized, suggested.raw, suggested.platform);
          }}
          className="inline-flex min-h-11 flex-1 items-center justify-center gap-1.5 rounded-control bg-accent px-3.5 text-xs font-semibold text-surface transition-colors hover:bg-accent-hover active:bg-accent-active sm:flex-initial"
        >
          <ClipboardIcon className="h-3.5 w-3.5" />
          <span>Tempel</span>
        </button>

        <button
          type="button"
          aria-label="Tutup saran clipboard"
          onClick={() => setDismissed(true)}
          className="inline-flex min-h-11 min-w-11 items-center justify-center rounded-control border border-accent/30 bg-surface text-accent-hover transition-colors hover:bg-surface-subtle"
        >
          <CloseIcon className="h-4 w-4" />
        </button>
      </div>
    </div>
  );
}
