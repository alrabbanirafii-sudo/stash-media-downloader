"use client";

import { PLATFORM_CONFIG, PLATFORM_ORDER, type Platform } from "@/lib/app-config";

interface PlatformTabsProps {
  activePlatform: Platform;
  onChange: (platform: Platform) => void;
  disabled?: boolean;
}

export function PlatformTabs({
  activePlatform,
  onChange,
  disabled = false,
}: PlatformTabsProps) {
  return (
    <div
      role="tablist"
      aria-label="Pilih platform"
      className="grid grid-cols-2 gap-1 rounded-card border border-border bg-surface-subtle p-1"
    >
      {PLATFORM_ORDER.map((id) => {
        const config = PLATFORM_CONFIG[id];
        const selected = activePlatform === id;
        return (
          <button
            key={id}
            type="button"
            role="tab"
            aria-selected={selected}
            disabled={disabled}
            onClick={() => onChange(id)}
            className={`min-h-11 rounded-control px-4 text-sm font-semibold transition-colors disabled:opacity-60 ${
              selected
                ? "border border-border bg-surface text-ink shadow-xs"
                : "border border-transparent text-ink-muted hover:text-ink"
            }`}
          >
            {config.label}
          </button>
        );
      })}
    </div>
  );
}
