const SHORT_MONTHS_ID = [
  "Jan",
  "Feb",
  "Mar",
  "Apr",
  "Mei",
  "Jun",
  "Jul",
  "Agu",
  "Sep",
  "Okt",
  "Nov",
  "Des",
] as const;

export function formatFileSize(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes <= 0) {
    return "0 B";
  }

  if (bytes < 1024) {
    return `${Math.round(bytes)} B`;
  }

  const kb = bytes / 1024;
  if (kb < 1024) {
    return `${kb.toFixed(1).replace(".", ",")} KB`;
  }

  const mb = kb / 1024;
  if (mb < 1024) {
    return `${mb.toFixed(1).replace(".", ",")} MB`;
  }

  const gb = mb / 1024;
  return `${gb.toFixed(1).replace(".", ",")} GB`;
}

export const formatBytes = formatFileSize;

export function formatDuration(seconds: number): string {
  if (!Number.isFinite(seconds) || seconds < 0) {
    return "00:00";
  }

  const total = Math.floor(seconds);
  const hours = Math.floor(total / 3600);
  const mins = Math.floor((total % 3600) / 60);
  const secs = total % 60;
  const pad = (n: number) => String(n).padStart(2, "0");

  if (hours > 0) {
    return `${pad(hours)}:${pad(mins)}:${pad(secs)}`;
  }
  return `${pad(mins)}:${pad(secs)}`;
}

function getZoneLabel(timeZone: string): string {
  if (timeZone === "Asia/Makassar") return "WITA";
  if (timeZone === "Asia/Jayapura") return "WIT";
  return "WIB";
}

function getDateParts(date: Date, timeZone: string): {
  year: number;
  month: number;
  day: number;
  hour: string;
  minute: string;
} {
  const formatter = new Intl.DateTimeFormat("en-GB", {
    timeZone,
    year: "numeric",
    month: "numeric",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  });

  const parts = formatter.formatToParts(date);
  const read = (type: string) => parts.find((p) => p.type === type)?.value ?? "0";
  const rawHour = read("hour");
  const hour = rawHour === "24" ? "00" : rawHour.padStart(2, "0");

  return {
    year: Number(read("year")),
    month: Number(read("month")),
    day: Number(read("day")),
    hour,
    minute: read("minute").padStart(2, "0"),
  };
}

export function formatDateId(iso: string, timeZone = "Asia/Jakarta"): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) {
    return iso;
  }

  const parts = getDateParts(date, timeZone);
  const monthLabel = SHORT_MONTHS_ID[parts.month - 1] ?? "Jan";
  const zoneLabel = getZoneLabel(timeZone);

  return `${parts.day} ${monthLabel} ${parts.year}, ${parts.hour}.${parts.minute} ${zoneLabel}`;
}

export function formatRelativeDate(
  iso: string,
  now: Date = new Date(),
  timeZone = "Asia/Jakarta"
): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) {
    return iso;
  }

  const target = getDateParts(date, timeZone);
  const current = getDateParts(now, timeZone);
  const zoneLabel = getZoneLabel(timeZone);

  const targetUtcDay = Date.UTC(target.year, target.month - 1, target.day);
  const currentUtcDay = Date.UTC(current.year, current.month - 1, current.day);
  const diffDays = Math.round((currentUtcDay - targetUtcDay) / 86_400_000);

  if (diffDays === 0) {
    return `Hari ini, ${target.hour}.${target.minute} ${zoneLabel}`;
  }
  if (diffDays === 1) {
    return "Kemarin";
  }
  return formatDateId(iso, timeZone);
}

/**
 * Bangun nama file aman lintas platform:
 * - TikTok tunggal: tiktok_{kodeVideo}_{kualitas}{dup}.{ext}
 * - Slide (carousel/slideshow/story): {platform}_{kode}_slide{N}{dup}.{ext}
 * - Instagram/X tunggal: {platform}_{kode}{dup}.{ext} (atau _{kualitas} jika diberikan)
 */
export function buildFileName(
  videoCode: string,
  quality: string | null,
  format: "mp4" | "mp3" | "jpg",
  duplicateIndex?: number,
  platform: "tiktok" | "instagram" | "x" = "tiktok",
  slideIndex?: number | null
): string {
  const safeCode =
    videoCode.replace(/[^a-zA-Z0-9_-]/g, "_").slice(0, 60) || "media";
  const ext = format === "mp3" ? "mp3" : format === "jpg" ? "jpg" : "mp4";
  const suffix =
    typeof duplicateIndex === "number" &&
    Number.isInteger(duplicateIndex) &&
    duplicateIndex >= 2
      ? ` (${duplicateIndex})`
      : "";

  if (
    typeof slideIndex === "number" &&
    Number.isInteger(slideIndex) &&
    slideIndex >= 1
  ) {
    return `${platform}_${safeCode}_slide${slideIndex}${suffix}.${ext}`;
  }

  if (platform === "instagram" || platform === "x") {
    const safeQuality = quality
      ? `_${quality.replace(/[^a-zA-Z0-9_-]/g, "_").slice(0, 20)}`
      : "";
    return `${platform}_${safeCode}${safeQuality}${suffix}.${ext}`;
  }

  const rawQuality =
    format === "mp3" ? "audio" : format === "jpg" ? "foto" : quality || "720p";
  const safeQuality =
    rawQuality.replace(/[^a-zA-Z0-9_-]/g, "_").slice(0, 20) || "audio";

  return `tiktok_${safeCode}_${safeQuality}${suffix}.${ext}`;
}
