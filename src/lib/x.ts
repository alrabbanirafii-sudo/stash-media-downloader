import type { AppErrorCode } from "./errors";

export type XInputKind = "status" | "short";

export type ParsedXInput =
  | {
      ok: true;
      kind: XInputKind;
      isShortLink: boolean;
      tweetId: string;
      normalizedUrl: string;
    }
  | {
      ok: false;
      code: Extract<AppErrorCode, "EMPTY_URL" | "INVALID_URL" | "UNRECOGNIZED_PATH">;
      message: string;
    };

const ALLOWED_X_HOSTS = new Set([
  "x.com",
  "www.x.com",
  "mobile.x.com",
  "twitter.com",
  "www.twitter.com",
  "mobile.twitter.com",
  "fxtwitter.com",
  "www.fxtwitter.com",
  "vxtwitter.com",
  "www.vxtwitter.com",
  "fixupx.com",
  "www.fixupx.com",
  "fixvx.com",
  "www.fixvx.com",
  "t.co",
]);

const ALLOWED_X_REDIRECT_HOSTS = new Set([
  "x.com",
  "www.x.com",
  "mobile.x.com",
  "twitter.com",
  "www.twitter.com",
  "mobile.twitter.com",
  "t.co",
]);

const SHORT_LINK_REGEX = /^\/([A-Za-z0-9]{4,32})(?:\/|$)/;
const STATUS_REGEX =
  /^\/([A-Za-z0-9_]{1,30}|i\/web|i)\/status(?:es)?\/(\d{5,25})(?:\/|$)/i;
const LIVE_OR_SPACE_REGEX = /^\/i\/(?:spaces|broadcasts)\//i;

function normalizeHost(hostname: string): string {
  return hostname.trim().toLowerCase().replace(/\.$/, "");
}

export function isAllowedXHost(hostname: string): boolean {
  return ALLOWED_X_HOSTS.has(normalizeHost(hostname));
}

export function isAllowedXRedirectHost(hostname: string): boolean {
  return ALLOWED_X_REDIRECT_HOSTS.has(normalizeHost(hostname));
}

function extractFirstXUrl(input: string): URL | null {
  const trimmed = input.trim();
  try {
    const direct = new URL(trimmed);
    if (
      (direct.protocol === "https:" || direct.protocol === "http:") &&
      isAllowedXHost(direct.hostname)
    ) {
      return direct;
    }
  } catch {
    // Coba ekstrak URL dari teks bagikan (misalnya berisi caption).
  }

  const matches = trimmed.match(/https?:\/\/[^\s"'<>]+/gi) ?? [];
  for (const raw of matches) {
    const cleaned = raw.replace(/[.,)!?;:]+$/, "");
    try {
      const candidate = new URL(cleaned);
      if (isAllowedXHost(candidate.hostname)) {
        return candidate;
      }
    } catch {
      // Abaikan kandidat URL rusak.
    }
  }

  return null;
}

export function parseXInput(input: string): ParsedXInput {
  if (typeof input !== "string" || !input.trim()) {
    return {
      ok: false,
      code: "EMPTY_URL",
      message: "Tempel link X dulu.",
    };
  }

  const parsedUrl = extractFirstXUrl(input);
  if (!parsedUrl) {
    return {
      ok: false,
      code: "INVALID_URL",
      message: "Link X tidak valid. Gunakan tautan dari x.com atau twitter.com.",
    };
  }

  const host = normalizeHost(parsedUrl.hostname);
  const pathname = parsedUrl.pathname || "/";

  if (host === "t.co") {
    const shortMatch = pathname.match(SHORT_LINK_REGEX);
    if (shortMatch?.[1]) {
      const code = shortMatch[1];
      return {
        ok: true,
        kind: "short",
        isShortLink: true,
        tweetId: code,
        normalizedUrl: `https://t.co/${code}`,
      };
    }
    return {
      ok: false,
      code: "UNRECOGNIZED_PATH",
      message: "Link pendek t.co tidak lengkap. Salin link penuh post X.",
    };
  }

  if (LIVE_OR_SPACE_REGEX.test(pathname)) {
    return {
      ok: false,
      code: "UNRECOGNIZED_PATH",
      message:
        "X Spaces dan siaran langsung belum didukung. Gunakan link post X yang berisi video, GIF, atau foto.",
    };
  }

  const statusMatch = pathname.match(STATUS_REGEX);
  if (statusMatch?.[1] && statusMatch?.[2]) {
    const rawUser = statusMatch[1];
    const tweetId = statusMatch[2];
    const userSegment =
      rawUser.toLowerCase() === "i/web" || rawUser.toLowerCase() === "i"
        ? "i"
        : rawUser;

    return {
      ok: true,
      kind: "status",
      isShortLink: false,
      tweetId,
      normalizedUrl: `https://x.com/${userSegment}/status/${tweetId}`,
    };
  }

  return {
    ok: false,
    code: "UNRECOGNIZED_PATH",
    message:
      "Link X tidak mengarah ke post tertentu. Salin link post X yang berisi video, GIF, atau foto.",
  };
}
