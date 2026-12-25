"use client";

import {
  DEFAULT_PREFERENCES,
  getPreferences,
  setPreferences,
  type DownloadFormat,
  type DownloadPlatform,
  type Preferences,
  type ThemeMode,
  type VideoQuality,
} from "./db";
import type { VideoOption } from "@/types/video";

const QUALITY_ORDER_DESC: readonly VideoQuality[] = [
  "1080p",
  "720p",
  "540p",
  "360p",
];

export async function loadPreferencesSafe(): Promise<Preferences> {
  try {
    return await getPreferences();
  } catch {
    return { ...DEFAULT_PREFERENCES };
  }
}

export async function savePreferencesSafe(
  format: DownloadFormat,
  quality: VideoQuality
): Promise<void> {
  try {
    await setPreferences({
      defaultFormat: format,
      defaultQuality: quality,
    });
  } catch {
    // Abaikan galat penyimpanan lokal agar pilihan UI tetap berjalan.
  }
}

export async function saveThemeSafe(theme: ThemeMode): Promise<void> {
  try {
    await setPreferences({ theme });
  } catch {
    // Abaikan galat penyimpanan lokal agar perpindahan tema tetap berjalan.
  }
}

export async function saveActivePlatformSafe(
  activePlatform: DownloadPlatform
): Promise<void> {
  try {
    await setPreferences({ activePlatform });
  } catch {
    // Abaikan galat penyimpanan lokal agar perpindahan tab tetap berjalan.
  }
}

export function pickInitialQuality(
  savedQuality: VideoQuality,
  options: VideoOption[]
): { quality: VideoQuality | null; fallbackUsed: boolean; notice: string | null } {
  const exact = options.find(
    (opt) => opt.format === "mp4" && opt.quality === savedQuality && opt.available
  );
  if (exact?.quality) {
    return {
      quality: exact.quality,
      fallbackUsed: false,
      notice: null,
    };
  }

  for (const candidate of QUALITY_ORDER_DESC) {
    const found = options.find(
      (opt) => opt.format === "mp4" && opt.quality === candidate && opt.available
    );
    if (found?.quality) {
      return {
        quality: found.quality,
        fallbackUsed: true,
        notice: `Kualitas ${savedQuality} tidak tersedia untuk video ini. Dipilih otomatis ke ${found.quality}.`,
      };
    }
  }

  return {
    quality: null,
    fallbackUsed: false,
    notice: null,
  };
}
