"use client";

import { useEffect, useRef, useState } from "react";
import { PLATFORM_CONFIG, type Platform } from "@/lib/app-config";
import { detectPlatformInput } from "@/lib/platforms";
import { AlertIcon, ClipboardIcon, CloseIcon } from "./Icons";

interface LinkInputProps {
  platform: Platform;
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
  platform,
  value,
  onChange,
  onValidLink,
  onClear,
  disabled = false,
  externalError = null,
}: LinkInputProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [errorState, setErrorState] = useState<{
    platform: Platform;
    message: string;
  } | null>(null);
  const [clipboardNotice, setClipboardNotice] = useState<{
    platform: Platform;
    message: string;
  } | null>(null);

  const config = PLATFORM_CONFIG[platform];

  useEffect(() => {
    inputRef.current?.focus();
  }, []);

  function validateAndEmit(rawValue: string, triggerFetch: boolean) {
    setClipboardNotice(null);
    const trimmed = rawValue.trim();
    if (!trimmed) {
      setErrorState(null);
      return;
    }

    const detected = detectPlatformInput(trimmed, platform);
    if (!detected.ok) {
      setErrorState({ platform, message: detected.message });
      return;
    }

    setErrorState(null);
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
    const detected = detectPlatformInput(value, platform);
    if (!detected.ok) {
      setErrorState({ platform, message: detected.message });
      inputRef.current?.focus();
      return;
    }
    setErrorState(null);
    onValidLink(detected.normalizedUrl, value.trim(), detected.platform);
  }

  async function handleClipboardClick() {
    setClipboardNotice(null);
    if (
      typeof navigator === "undefined" ||
      !navigator.clipboard ||
      typeof navigator.clipboard.readText !== "function"
    ) {
      setClipboardNotice({
        platform,
        message:
          "Browser tidak mendukung baca clipboard otomatis. Tempel link secara manual di kolom ini.",
      });
      inputRef.current?.focus();
      return;
    }

    try {
      const text = await navigator.clipboard.readText();
      const trimmed = text.trim();
      if (!trimmed) {
        setClipboardNotice({
          platform,
          message: config.clipboardEmptyText,
        });
        inputRef.current?.focus();
        return;
      }

      onChange(trimmed);
      const detected = detectPlatformInput(trimmed, platform);
      if (!detected.ok) {
        setErrorState({ platform, message: detected.message });
        inputRef.current?.focus();
        return;
      }

      setErrorState(null);
      onValidLink(detected.normalizedUrl, trimmed, detected.platform);
    } catch {
      setClipboardNotice({
        platform,
        message:
          "Browser tidak mengizinkan akses clipboard. Tempel link secara manual di kolom ini.",
      });
      inputRef.current?.focus();
    }
  }

  function handleClearClick() {
    setErrorState(null);
    setClipboardNotice(null);
    onClear();
    inputRef.current?.focus();
  }

  const inlineError =
    errorState && errorState.platform === platform ? errorState.message : null;
  const displayedNotice =
    clipboardNotice && clipboardNotice.platform === platform
      ? clipboardNotice.message
      : null;
  const displayedError = inlineError || externalError;
  const errorId = "media-url-error";
  const helpId = "media-url-help";

  return (
    <form
      onSubmit={handleSubmit}
      className="rounded-card border border-border bg-surface p-4"
      noValidate
    >
      <label
        htmlFor="media-url"
        className="block text-sm font-semibold text-ink"
      >
        {config.inputLabel}
      </label>

      <div className="relative mt-2 flex items-center">
        <input
          ref={inputRef}
          id="media-url"
          name="url"
          type={platform === "instagram" ? "text" : "url"}
          inputMode={platform === "instagram" ? "text" : "url"}
          autoComplete="off"
          autoCorrect="off"
          autoCapitalize="none"
          spellCheck={false}
          disabled={disabled}
          value={value}
          onChange={(e) => handleChange(e.target.value)}
          onPaste={handlePaste}
          placeholder={config.placeholder}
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
        {config.helpText}{" "}
        <span className="font-mono text-[11px] text-ink-muted">
          {config.exampleText}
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

      {displayedNotice && (
        <p
          role="status"
          aria-live="polite"
          className="mt-2.5 rounded-chip border border-warning-border/40 bg-warning-bg px-3 py-2 text-xs leading-relaxed text-warning"
        >
          {displayedNotice}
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
          {config.submitLabel}
        </button>
      </div>
    </form>
  );
}
