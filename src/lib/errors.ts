export type AppErrorCode =
  | "EMPTY_URL"
  | "INVALID_URL"
  | "UNRECOGNIZED_PATH"
  | "EXPIRED_SHORT_LINK"
  | "PRIVATE_VIDEO"
  | "VIDEO_NOT_FOUND"
  | "VIDEO_UNAVAILABLE"
  | "REGION_RESTRICTED"
  | "RATE_LIMITED"
  | "COOKIE_REQUIRED"
  | "NO_ACTIVE_STORY"
  | "NETWORK_ERROR"
  | "PROVIDER_ERROR"
  | "INVALID_PARAMS"
  | "UNKNOWN";

export const ERROR_MESSAGES: Record<AppErrorCode, string> = {
  EMPTY_URL: "Tempel link TikTok dulu.",
  INVALID_URL:
    "Ini bukan link TikTok. Salin link dari tombol Bagikan di TikTok.",
  UNRECOGNIZED_PATH: "Format link TikTok tidak dikenali.",
  EXPIRED_SHORT_LINK:
    "Link pendek ini sudah kedaluwarsa atau tidak ditemukan. Buka videonya di TikTok, lalu salin link baru.",
  PRIVATE_VIDEO: "Video ini privat sehingga tidak bisa diunduh.",
  VIDEO_NOT_FOUND: "Video tidak ditemukan, mungkin sudah dihapus.",
  VIDEO_UNAVAILABLE:
    "Video tidak bisa diakses. Pastikan akun dan videonya bersifat publik, belum dihapus, dan link sudah benar.",
  REGION_RESTRICTED: "Video ini dibatasi di wilayahmu.",
  RATE_LIMITED: "Terlalu banyak permintaan, coba lagi dalam 30 detik",
  COOKIE_REQUIRED:
    "Instagram Story butuh cookie sesi Instagram lokal. Tambahkan INSTAGRAM_COOKIE di file .env.local (disarankan pakai akun kedua), lalu restart server.",
  NO_ACTIVE_STORY:
    "Akun ini belum punya story aktif dalam 24 jam terakhir, atau akunnya bersifat privat.",
  NETWORK_ERROR: "Koneksi terputus, coba lagi.",
  PROVIDER_ERROR: "Layanan sumber sedang bermasalah. Coba lagi sebentar.",
  INVALID_PARAMS: "Parameter tidak valid: link TikTok tidak dikenali.",
  UNKNOWN: "Terjadi kendala yang tidak terduga. Coba lagi.",
};

export function getErrorMessage(code: AppErrorCode, fallback?: string): string {
  return ERROR_MESSAGES[code] ?? fallback ?? ERROR_MESSAGES.UNKNOWN;
}
