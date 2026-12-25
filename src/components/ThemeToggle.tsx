"use client";

import { useEffect, useState } from "react";
import type { ThemeMode } from "@/lib/db";
import { loadPreferencesSafe, saveThemeSafe } from "@/lib/preferences";
import { MoonIcon, SunIcon } from "./Icons";

function updateMetaThemeColor(mode: ThemeMode) {
  const color = mode === "dark" ? "#121210" : "#0F6E6E";
  const metas = document.querySelectorAll('meta[name="theme-color"]');
  metas.forEach((meta) => {
    meta.setAttribute("content", color);
  });
}

function applyTheme(mode: ThemeMode) {
  document.documentElement.dataset.theme = mode;
  updateMetaThemeColor(mode);
}

export function ThemeToggle() {
  const [theme, setTheme] = useState<ThemeMode>("light");
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    let active = true;
    const media = window.matchMedia("(prefers-color-scheme: dark)");
    let hasExplicitPreference = false;

    const handleOsChange = (event: MediaQueryListEvent) => {
      if (!active || hasExplicitPreference) return;
      const next: ThemeMode = event.matches ? "dark" : "light";
      setTheme(next);
      updateMetaThemeColor(next);
    };

    media.addEventListener("change", handleOsChange);

    void loadPreferencesSafe().then((prefs) => {
      if (!active) return;
      if (prefs.theme === "light" || prefs.theme === "dark") {
        hasExplicitPreference = true;
        applyTheme(prefs.theme);
        setTheme(prefs.theme);
      } else {
        const osMode: ThemeMode = media.matches ? "dark" : "light";
        delete document.documentElement.dataset.theme;
        setTheme(osMode);
      }
      setMounted(true);
    });

    return () => {
      active = false;
      media.removeEventListener("change", handleOsChange);
    };
  }, []);

  function handleToggle() {
    const next: ThemeMode = theme === "dark" ? "light" : "dark";
    applyTheme(next);
    setTheme(next);
    void saveThemeSafe(next);
  }

  const isDark = mounted && theme === "dark";

  return (
    <button
      type="button"
      onClick={handleToggle}
      aria-pressed={isDark}
      aria-label={isDark ? "Aktifkan mode terang" : "Aktifkan mode gelap"}
      className="inline-flex min-h-11 shrink-0 items-center gap-1.5 rounded-control border border-border-strong bg-surface px-3 text-xs font-semibold text-ink transition-colors hover:bg-surface-subtle active:bg-border/50"
    >
      {isDark ? (
        <>
          <SunIcon className="h-4 w-4 shrink-0" />
          <span>Terang</span>
        </>
      ) : (
        <>
          <MoonIcon className="h-4 w-4 shrink-0" />
          <span>Gelap</span>
        </>
      )}
    </button>
  );
}
