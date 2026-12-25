import type { AppErrorCode } from "./errors";

export const ALLOWED_INSTAGRAM_HOSTS = new Set<string>([
  "instagram.com",
  "www.instagram.com",
  "m.instagram.com",
  "instagr.am",
  "www.instagr.am",
]);

const RESERVED_PATHS = new Set<string>([
  "explore",
  "accounts",
  "direct",
  "about",
  "legal",
  "developer",
  "api",
  "graphql",
  "p",
  "reel",
  "reels",
  "tv",
  "stories",
  "share",
  "web",
  "static",
  "challenge",
  "emails",
  "directory",
  "tags",
  "locations",
]);

const IG_ALPHABET =
  "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_";

export type InstagramInputKind =
  | "post"
  | "reel"
  | "share"
  | "story"
  | "stories_all";

export type ParseInstagramResult =
  | {
      ok: true;
      kind: InstagramInputKind;
      code: string;
      username?: string;
      storyId?: string;
      isShortLink: boolean;
      normalizedUrl: string;
    }
  | {
      ok: false;
      code: Extract<AppErrorCode, "EMPTY_URL" | "INVALID_URL" | "UNRECOGNIZED_PATH">;
      message: string;
    };

export function isAllowedInstagramHost(hostname: string): boolean {
  const normalized = hostname.trim().toLowerCase().replace(/\.$/, "");
  return ALLOWED_INSTAGRAM_HOSTS.has(normalized);
}

export function shortcodeToMediaId(shortcode: string): string | null {
  const clean = shortcode.trim();
  if (!clean || !/^[A-Za-z0-9_-]+$/.test(clean)) {
    return null;
  }

  let id = BigInt(0);
  const base = BigInt(64);
  for (const ch of clean) {
    const idx = IG_ALPHABET.indexOf(ch);
    if (idx < 0) {
      return null;
    }
    id = id * base + BigInt(idx);
  }
  return id.toString();
}

const POST_OR_REEL_REGEX =
  /^\/(?:([A-Za-z0-9._]{1,30})\/)?(p|reel|reels|tv)\/([A-Za-z0-9_-]{3,40})(?:\/|$)/i;
const SHARE_REGEX = /^\/share\/(?:([A-Za-z0-9_-]+)\/)?([A-Za-z0-9_-]{3,60})(?:\/|$)/i;
const STORY_WITH_ID_REGEX = /^\/stories\/([A-Za-z0-9._]{1,30})\/(\d+)(?:\/|$)/i;
const STORY_PROFILE_REGEX = /^\/stories\/([A-Za-z0-9._]{1,30})(?:\/|$)/i;
const PROFILE_REGEX = /^\/([A-Za-z0-9._]{1,30})\/?$/;
const HANDLE_REGEX = /^@([A-Za-z0-9._]{1,30})$/;

export function parseInstagramInput(input: string): ParseInstagramResult {
  if (typeof input !== "string") {
    return {
      ok: false,
      code: "EMPTY_URL",
      message: "Tempel link Instagram atau ketik @username dulu.",
    };
  }

  const trimmed = input.trim();
  if (!trimmed) {
    return {
      ok: false,
      code: "EMPTY_URL",
      message: "Tempel link Instagram atau ketik @username dulu.",
    };
  }

  const handleMatch = trimmed.match(HANDLE_REGEX);
  if (handleMatch) {
    const username = handleMatch[1].toLowerCase();
    if (RESERVED_PATHS.has(username)) {
      return {
        ok: false,
        code: "UNRECOGNIZED_PATH",
        message: "Username Instagram tidak valid.",
      };
    }
    return {
      ok: true,
      kind: "stories_all",
      code: `story_${username}`,
      username,
      isShortLink: false,
      normalizedUrl: `https://www.instagram.com/stories/${username}/`,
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
        if (isAllowedInstagramHost(candidateUrl.hostname)) {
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
      message:
        "Ini bukan link Instagram atau @username yang valid. Contoh: instagram.com/p/CODE/ atau @namaakun.",
    };
  }

  if (parsed.protocol !== "http:" && parsed.protocol !== "https:") {
    return {
      ok: false,
      code: "INVALID_URL",
      message: "Ini bukan link Instagram. Salin link dari tombol Bagikan di Instagram.",
    };
  }

  const host = parsed.hostname.toLowerCase().replace(/\.$/, "");
  if (!isAllowedInstagramHost(host)) {
    return {
      ok: false,
      code: "INVALID_URL",
      message: "Ini bukan link Instagram. Salin link dari tombol Bagikan di Instagram.",
    };
  }

  const pathname = parsed.pathname;

  const shareMatch = pathname.match(SHARE_REGEX);
  if (shareMatch) {
    const typeSeg = shareMatch[1];
    const shareCode = shareMatch[2];
    const normalizedPath = typeSeg
      ? `/share/${typeSeg}/${shareCode}/`
      : `/share/${shareCode}/`;
    return {
      ok: true,
      kind: "share",
      code: shareCode,
      isShortLink: true,
      normalizedUrl: `https://www.instagram.com${normalizedPath}`,
    };
  }

  const postMatch = pathname.match(POST_OR_REEL_REGEX);
  if (postMatch) {
    const owner = postMatch[1]?.toLowerCase();
    const segment = postMatch[2].toLowerCase();
    const shortcode = postMatch[3];
    if (owner && RESERVED_PATHS.has(owner)) {
      return {
        ok: false,
        code: "UNRECOGNIZED_PATH",
        message: "Format link Instagram tidak dikenali.",
      };
    }
    const isReel = segment === "reel" || segment === "reels" || segment === "tv";
    return {
      ok: true,
      kind: isReel ? "reel" : "post",
      code: shortcode,
      isShortLink: false,
      normalizedUrl: isReel
        ? `https://www.instagram.com/reel/${shortcode}/`
        : `https://www.instagram.com/p/${shortcode}/`,
    };
  }

  const storyIdMatch = pathname.match(STORY_WITH_ID_REGEX);
  if (storyIdMatch) {
    const username = storyIdMatch[1].toLowerCase();
    const storyId = storyIdMatch[2];
    if (username === "highlights") {
      return {
        ok: false,
        code: "UNRECOGNIZED_PATH",
        message: "Format highlight Instagram belum didukung di tahap ini.",
      };
    }
    return {
      ok: true,
      kind: "story",
      code: `${username}_${storyId}`,
      username,
      storyId,
      isShortLink: false,
      normalizedUrl: `https://www.instagram.com/stories/${username}/${storyId}/`,
    };
  }

  const storyProfileMatch = pathname.match(STORY_PROFILE_REGEX);
  if (storyProfileMatch) {
    const username = storyProfileMatch[1].toLowerCase();
    if (username === "highlights") {
      return {
        ok: false,
        code: "UNRECOGNIZED_PATH",
        message: "Format highlight Instagram belum didukung di tahap ini.",
      };
    }
    return {
      ok: true,
      kind: "stories_all",
      code: `story_${username}`,
      username,
      isShortLink: false,
      normalizedUrl: `https://www.instagram.com/stories/${username}/`,
    };
  }

  const profileMatch = pathname.match(PROFILE_REGEX);
  if (profileMatch) {
    const username = profileMatch[1].toLowerCase();
    if (!RESERVED_PATHS.has(username)) {
      return {
        ok: true,
        kind: "stories_all",
        code: `story_${username}`,
        username,
        isShortLink: false,
        normalizedUrl: `https://www.instagram.com/stories/${username}/`,
      };
    }
  }

  return {
    ok: false,
    code: "UNRECOGNIZED_PATH",
    message:
      "Format link Instagram tidak dikenali. Gunakan link post, Reels, carousel, story, atau @username.",
  };
}
