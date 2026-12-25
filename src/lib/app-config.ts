export type Platform = "tiktok" | "instagram";

export const APP_NAME = "Media Downloader";
export const APP_SHORT_NAME = "Media DL";
export const APP_DESCRIPTION =
  "Unduh video, foto, carousel, dan story dari TikTok atau Instagram tanpa iklan dan tanpa pelacak.";

export interface PlatformUiConfig {
  id: Platform;
  label: string;
  inputLabel: string;
  placeholder: string;
  helpText: string;
  exampleText: string;
  submitLabel: string;
  emptyHistoryText: string;
  clipboardEmptyText: string;
}

export const PLATFORM_ORDER: readonly Platform[] = ["tiktok", "instagram"];

export const PLATFORM_CONFIG: Record<Platform, PlatformUiConfig> = {
  tiktok: {
    id: "tiktok",
    label: "TikTok",
    inputLabel: "Link TikTok",
    placeholder: "Tempel link video, foto, atau story TikTok",
    helpText: "Mendukung video, foto slideshow, dan story publik TikTok.",
    exampleText: "Contoh: vt.tiktok.com/ZSabc123/",
    submitLabel: "Cek link",
    emptyHistoryText: "Video atau foto TikTok yang kamu unduh akan muncul di sini.",
    clipboardEmptyText:
      "Clipboard belum berisi link TikTok. Salin link dari aplikasi TikTok, lalu coba lagi.",
  },
  instagram: {
    id: "instagram",
    label: "Instagram",
    inputLabel: "Link Instagram atau @username",
    placeholder: "Tempel link Reels/Post/Story atau ketik @username",
    helpText:
      "Mendukung foto, Reels, carousel, dan story (tempel link atau @username).",
    exampleText: "Contoh: instagram.com/p/CODE/ atau @namaakun",
    submitLabel: "Cek link",
    emptyHistoryText:
      "Foto, Reels, carousel, atau story Instagram yang kamu unduh akan muncul di sini.",
    clipboardEmptyText:
      "Clipboard belum berisi link Instagram. Salin link dari aplikasi Instagram, lalu coba lagi.",
  },
};
