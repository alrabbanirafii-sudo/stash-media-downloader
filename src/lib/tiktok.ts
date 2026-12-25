import { ERROR_MESSAGES, type AppErrorCode } from "./errors";

export const ALLOWED_TIKTOK_HOSTS = new Set<string>([
  "tiktok.com",
  "www.tiktok.com",
  "m.tiktok.com",
  "vt.tiktok.com",
  "vm.tiktok.com",
]);

export type ParseTikTokResult =
  | {
      ok: true;
      videoCode: string;
      isShortLink: boolean;
      normalizedUrl: string;
      contentType?: "video" | "photo" | "story";
    }
  | {
      ok: false;
      code: Extract<AppErrorCode, "EMPTY_URL" | "INVALID_URL" | "UNRECOGNIZED_PATH">;
      message: string;
    };

export function isAllowedTikTokHost(hostname: string): boolean {
  const normalized = hostname.trim().toLowerCase().replace(/\.$/, "");
  return ALLOWED_TIKTOK_HOSTS.has(normalized);
}

const VIDEO_PATH_REGEX = /^\/@[^/]+\/video\/(\d+)(?:\/|$)/i;
const PHOTO_PATH_REGEX = /^\/@[^/]+\/photo\/(\d+)(?:\/|$)/i;
const STORY_PATH_REGEX = /^\/@[^/]+\/story\/(\d+)(?:\/|$)/i;
const SHORT_PATH_REGEX = /^\/([A-Za-z0-9_-]{3,40})(?:\/|$)/;
const T_SHORT_PATH_REGEX = /^\/t\/([A-Za-z0-9_-]{3,40})(?:\/|$)/;
const MOBILE_V_PATH_REGEX = /^\/v\/(\d+)\.html$/i;

export function parseTikTokUrl(input: string): ParseTikTokResult {
  if (typeof input !== "string") {
    return {
      ok: false,
      code: "EMPTY_URL",
      message: ERROR_MESSAGES.EMPTY_URL,
    };
  }

  const trimmed = input.trim();
  if (!trimmed) {
    return {
      ok: false,
      code: "EMPTY_URL",
      message: ERROR_MESSAGES.EMPTY_URL,
    };
  }

  let parsed: URL | null = null;
  try {
    parsed = new URL(trimmed);
  } catch {
    const candidates = trimmed.match(/https?:\/\/[^\s"'<>]+/gi) ?? [];
    for (const rawCandidate of candidates) {
      const cleaned = rawCandidate.replace(/[.,)!?;:]+$/, "");
      try {
        const candidateUrl = new URL(cleaned);
        if (isAllowedTikTokHost(candidateUrl.hostname)) {
          parsed = candidateUrl;
          break;
        }
        if (!parsed) {
          parsed = candidateUrl;
        }
      } catch {
        // Lanjut ke kandidat URL berikutnya.
      }
    }
  }

  if (!parsed) {
    return {
      ok: false,
      code: "INVALID_URL",
      message: ERROR_MESSAGES.INVALID_URL,
    };
  }

  if (parsed.protocol !== "http:" && parsed.protocol !== "https:") {
    return {
      ok: false,
      code: "INVALID_URL",
      message: ERROR_MESSAGES.INVALID_URL,
    };
  }

  const host = parsed.hostname.toLowerCase().replace(/\.$/, "");
  if (!isAllowedTikTokHost(host)) {
    return {
      ok: false,
      code: "INVALID_URL",
      message: ERROR_MESSAGES.INVALID_URL,
    };
  }

  const pathname = parsed.pathname;

  if (host === "vt.tiktok.com" || host === "vm.tiktok.com") {
    const match = pathname.match(SHORT_PATH_REGEX);
    if (!match) {
      return {
        ok: false,
        code: "UNRECOGNIZED_PATH",
        message: ERROR_MESSAGES.UNRECOGNIZED_PATH,
      };
    }
    const videoCode = match[1];
    return {
      ok: true,
      videoCode,
      isShortLink: true,
      normalizedUrl: `https://${host}/${videoCode}/`,
    };
  }

  const videoMatch = pathname.match(VIDEO_PATH_REGEX);
  if (videoMatch) {
    const videoCode = videoMatch[1];
    const cleanPath = pathname.match(/^(\/@[^/]+\/video\/\d+)/i)?.[1] ?? pathname;
    return {
      ok: true,
      videoCode,
      isShortLink: false,
      normalizedUrl: `https://www.tiktok.com${cleanPath}`,
      contentType: "video",
    };
  }

  const photoMatch = pathname.match(PHOTO_PATH_REGEX);
  if (photoMatch) {
    const videoCode = photoMatch[1];
    const cleanPath = pathname.match(/^(\/@[^/]+\/photo\/\d+)/i)?.[1] ?? pathname;
    return {
      ok: true,
      videoCode,
      isShortLink: false,
      normalizedUrl: `https://www.tiktok.com${cleanPath}`,
      contentType: "photo",
    };
  }

  const storyMatch = pathname.match(STORY_PATH_REGEX);
  if (storyMatch) {
    const videoCode = storyMatch[1];
    const cleanPath = pathname.match(/^(\/@[^/]+\/story\/\d+)/i)?.[1] ?? pathname;
    return {
      ok: true,
      videoCode,
      isShortLink: false,
      normalizedUrl: `https://www.tiktok.com${cleanPath}`,
      contentType: "story",
    };
  }

  const tMatch = pathname.match(T_SHORT_PATH_REGEX);
  if (tMatch && (host === "tiktok.com" || host === "www.tiktok.com")) {
    const videoCode = tMatch[1];
    return {
      ok: true,
      videoCode,
      isShortLink: true,
      normalizedUrl: `https://www.tiktok.com/t/${videoCode}/`,
    };
  }

  const mobileMatch = pathname.match(MOBILE_V_PATH_REGEX);
  if (mobileMatch && host === "m.tiktok.com") {
    const videoCode = mobileMatch[1];
    return {
      ok: true,
      videoCode,
      isShortLink: false,
      normalizedUrl: `https://m.tiktok.com/v/${videoCode}.html`,
    };
  }

  return {
    ok: false,
    code: "UNRECOGNIZED_PATH",
    message: ERROR_MESSAGES.UNRECOGNIZED_PATH,
  };
}
