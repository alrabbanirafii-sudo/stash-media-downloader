"use client";

import { useEffect, useRef, useState } from "react";
import { PLATFORM_CONFIG, PLATFORM_ORDER, type Platform } from "@/lib/app-config";
import { detectPlatformInput } from "@/lib/platforms";
import { AlertIcon, ClipboardIcon, CloseIcon } from "./Icons";

interface LinkInputProps {
  value: string;
  onChange: (value: string) => void;
  onValidLink: (
    normalizedUrl: string,
    rawUrl: string,
    detectedPlatform: Platform
  ) => void;
  onClear: () => void;
  disabled?: boolean;
  externalError?: string | null;
}

export function LinkInput({
  value,
  onChange,
  onValidLink,
  onClear,
  disabled = false,
  externalError = null,
}: LinkInputProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [inlineError, setInlineError] = useState<string | null>(null);
  const [clipboardNotice, setClipboardNotice] = useState<string | null>(null);

  useEffect(() => {
    inputRef.current?.focus();
  }, []);

  const liveDetected = value.trim() ? detectPlatformInput(value) : null;
  const activeDetectedPlatform: Platform | null = liveDetected?.ok
    ? liveDetected.platform
    : null;

  function validateAndEmit(rawValue: string, triggerFetch: boolean) {
    setClipboardNotice(null);
    const trimmed = rawValue.trim();
    if (!trimmed) {
      setInlineError(null);
      return;
    }

    const detected = detectPlatformInput(trimmed);
    if (!detected.ok) {
      setInlineError(detected.message);
      return;
    }

    setInlineError(null);
    if (triggerFetch) {
      onValidLink(detected.normalizedUrl, trimmed, detected.platform);
    }
  }

  function handleChange(nextValue: string) {
    onChange(nextValue);
    validateAndEmit(nextValue, false);
  }

  function handlePaste(event: React.ClipboardEvent<HTMLInputElement>) {
    const pasted = event.clipboardData.getData("text");
    if (!pasted) return;
    event.preventDefault();
    onChange(pasted);
    validateAndEmit(pasted, true);
  }

  function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const detected = detectPlatformInput(value);
    if (!detected.ok) {
      setInlineError(detected.message);
      inputRef.current?.focus();
      return;
    }
    setInlineError(null);
    onValidLink(detected.normalizedUrl, value.trim(), detected.platform);
  }

  async function handleClipboardClick() {
    setClipboardNotice(null);
    if (
      typeof navigator === "undefined" ||
      !navigator.clipboard ||
      typeof navigator.clipboard.readText !== "function"
    ) {
      setClipboardNotice(
        "Browser tidak mendukung baca clipboard otomatis. Tempel link secara manual di kolom ini."
      );
      inputRef.current?.focus();
      return;
    }

    try {
      const text = await navigator.clipboard.readText();
      const trimmed = text.trim();
      if (!trimmed) {
        setClipboardNotice(
          "Clipboard belum berisi link yang didukung. Salin link dari TikTok atau Instagram, lalu coba lagi."
        );
        inputRef.current?.focus();
        return;
      }

      onChange(trimmed);
      const detected = detectPlatformInput(trimmed);
      if (!detected.ok) {
        setInlineError(detected.message);
        inputRef.current?.focus();
        return;
      }

      setInlineError(null);
      onValidLink(detected.normalizedUrl, trimmed, detected.platform);
    } catch {
      setClipboardNotice(
        "Browser tidak mengizinkan akses clipboard. Tempel link secara manual di kolom ini."
      );
      inputRef.current?.focus();
    }
  }

  function handleClearClick() {
    setInlineError(null);
    setClipboardNotice(null);
    onClear();
    inputRef.current?.focus();
  }

  const displayedError = inlineError || externalError;
  const errorId = "media-url-error";
  const helpId = "media-url-help";

  return (
    <form
      onSubmit={handleSubmit}
      className="rounded-card border border-border bg-surface p-4"
      noValidate
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <label
          htmlFor="media-url"
          className="text-sm font-semibold text-ink"
        >
          Link media atau @username
        </label>

        <div
          className="flex items-center gap-1.5"
          aria-label="Platform yang didukung"
        >
          {PLATFORM_ORDER.map((id) => {
            const isActive = activeDetectedPlatform === id;
            return (
              <span
                key={id}
                className={`inline-flex items-center rounded-chip border px-2 py-0.5 text-[11px] font-semibold transition-colors ${
                  isActive
                    ? "border-accent/50 bg-accent-soft text-accent-hover"
                    : "border-border bg-surface-subtle text-ink-muted"
                }`}
              >
                {PLATFORM_CONFIG[id].label}
              </span>
            );
          })}
        </div>
      </div>

      <div className="relative mt-2 flex items-center">
        <input
          ref={inputRef}
          id="media-url"
          name="url"
          type="text"
          inputMode="text"
          autoComplete="off"
          autoCorrect="off"
          autoCapitalize="none"
          spellCheck={false}
          disabled={disabled}
          value={value}
          onChange={(e) => handleChange(e.target.value)}
          onPaste={handlePaste}
          placeholder="Tempel link TikTok / Instagram atau @username"
          aria-invalid={Boolean(displayedError)}
          aria-describedby={`${helpId}${displayedError ? ` ${errorId}` : ""}`}
          className={`min-h-12 w-full rounded-control border bg-surface pl-3.5 text-base text-ink placeholder:text-ink-muted/80 transition-colors ${
            value ? "pr-12" : "pr-3.5"
          } ${
            displayedError
              ? "border-error-border bg-error-bg/40"
              : "border-border-strong hover:border-ink"
          }`}
        />
        {value && (
          <button
            type="button"
            onClick={handleClearClick}
            disabled={disabled}
            aria-label="Hapus link"
            className="absolute right-0.5 flex min-h-11 min-w-11 items-center justify-center rounded-control text-ink-muted transition-colors hover:bg-surface-subtle hover:text-ink active:bg-border/60"
          >
            <CloseIcon className="h-4 w-4" />
          </button>
        )}
      </div>

      <p id={helpId} className="mt-2 text-xs leading-relaxed text-ink-muted">
        Mendukung video, foto, carousel, dan story TikTok atau Instagram.{" "}
        <span className="font-mono text-[11px] text-ink-muted">
          Contoh: vt.tiktok.com/... · instagram.com/p/... · @namaakun
        </span>
      </p>

      {displayedError && (
        <div
          id={errorId}
          role="alert"
          aria-live="polite"
          className="mt-2.5 flex items-start gap-2 rounded-chip border border-error-border/50 bg-error-bg px-3 py-2 text-xs font-medium leading-relaxed text-error"
        >
          <AlertIcon className="mt-0.5 h-4 w-4 shrink-0" />
          <span>{displayedError}</span>
        </div>
      )}

      {clipboardNotice && (
        <p
          role="status"
          aria-live="polite"
          className="mt-2.5 rounded-chip border border-warning-border/40 bg-warning-bg px-3 py-2 text-xs leading-relaxed text-warning"
        >
          {clipboardNotice}
        </p>
      )}

      <div className="mt-3 flex flex-col gap-2 sm:flex-row">
        <button
          type="button"
          onClick={handleClipboardClick}
          disabled={disabled}
          className="inline-flex min-h-11 flex-1 items-center justify-center gap-2 rounded-control border border-border-strong bg-surface px-4 text-sm font-medium text-ink transition-colors hover:bg-surface-subtle active:bg-border/50 disabled:opacity-60"
        >
          <ClipboardIcon className="h-4 w-4 shrink-0" />
          <span>Tempel dari Clipboard</span>
        </button>

        <button
          type="submit"
          disabled={disabled || !value.trim()}
          className="inline-flex min-h-11 items-center justify-center rounded-control border border-ink bg-ink px-4 text-sm font-medium text-surface transition-colors hover:bg-ink/90 active:bg-ink/80 disabled:border-border disabled:bg-surface-subtle disabled:text-ink-muted"
        >
          Cek link
        </button>
      </div>
    </form>
  );
}
