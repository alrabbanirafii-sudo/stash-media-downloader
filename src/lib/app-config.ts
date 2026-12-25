export type Platform = "tiktok" | "instagram" | "x";

export const APP_NAME = "Stash";
export const APP_SHORT_NAME = "Stash";
export const APP_DESCRIPTION =
  "Simpan video & foto TikTok, Instagram, dan X tanpa watermark dan tanpa iklan.";

export interface PlatformUiConfig {
  id: Platform;
  label: string;
  emptyHistoryText: string;
}

export const PLATFORM_ORDER: readonly Platform[] = ["tiktok", "instagram", "x"];

export const PLATFORM_CONFIG: Record<Platform, PlatformUiConfig> = {
  tiktok: {
    id: "tiktok",
    label: "TikTok",
    emptyHistoryText: "Belum ada riwayat TikTok.",
  },
  instagram: {
    id: "instagram",
    label: "Instagram",
    emptyHistoryText: "Belum ada riwayat Instagram.",
  },
  x: {
    id: "x",
    label: "X",
    emptyHistoryText: "Belum ada riwayat X.",
  },
};
