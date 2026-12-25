import type { Platform } from "./app-config";
import type { AppErrorCode } from "./errors";
import {
  isAllowedInstagramHost,
  parseInstagramInput,
  type InstagramInputKind,
} from "./instagram";
import { isAllowedTikTokHost, parseTikTokUrl } from "./tiktok";
import { isAllowedXHost, parseXInput, type XInputKind } from "./x";

export type DetectedPlatformInput =
  | {
      ok: true;
      platform: "tiktok";
      videoCode: string;
      isShortLink: boolean;
      normalizedUrl: string;
      contentType?: "video" | "photo" | "story";
    }
  | {
      ok: true;
      platform: "instagram";
      videoCode: string;
      isShortLink: boolean;
      normalizedUrl: string;
      igKind: InstagramInputKind;
    }
  | {
      ok: true;
      platform: "x";
      videoCode: string;
      isShortLink: boolean;
      normalizedUrl: string;
      xKind: XInputKind;
    }
  | {
      ok: false;
      code: Extract<AppErrorCode, "EMPTY_URL" | "INVALID_URL" | "UNRECOGNIZED_PATH">;
      message: string;
    };

function extractCandidateUrls(input: string): URL[] {
  const results: URL[] = [];
  const trimmed = input.trim();
  try {
    results.push(new URL(trimmed));
    return results;
  } catch {
    const matches = trimmed.match(/https?:\/\/[^\s"'<>]+/gi) ?? [];
    for (const raw of matches) {
      const cleaned = raw.replace(/[.,)!?;:]+$/, "");
      try {
        results.push(new URL(cleaned));
      } catch {
        // Abaikan kandidat URL yang tidak valid.
      }
    }
  }
  return results;
}

export function detectPlatformInput(
  input: string,
  _preferredPlatform?: Platform
): DetectedPlatformInput {
  void _preferredPlatform;

  if (typeof input !== "string" || !input.trim()) {
    return {
      ok: false,
      code: "EMPTY_URL",
      message: "Tempel link TikTok, Instagram, atau X dulu.",
    };
  }

  const trimmed = input.trim();

  const tiktokResult = parseTikTokUrl(trimmed);
  if (tiktokResult.ok) {
    return {
      ok: true,
      platform: "tiktok",
      videoCode: tiktokResult.videoCode,
      isShortLink: tiktokResult.isShortLink,
      normalizedUrl: tiktokResult.normalizedUrl,
      contentType: tiktokResult.contentType,
    };
  }

  const instagramResult = parseInstagramInput(trimmed);
  if (instagramResult.ok) {
    return {
      ok: true,
      platform: "instagram",
      videoCode: instagramResult.code,
      isShortLink: instagramResult.isShortLink,
      normalizedUrl: instagramResult.normalizedUrl,
      igKind: instagramResult.kind,
    };
  }

  const xResult = parseXInput(trimmed);
  if (xResult.ok) {
    return {
      ok: true,
      platform: "x",
      videoCode: xResult.tweetId,
      isShortLink: xResult.isShortLink,
      normalizedUrl: xResult.normalizedUrl,
      xKind: xResult.kind,
    };
  }

  const candidates = extractCandidateUrls(trimmed);
  if (candidates.some((u) => isAllowedTikTokHost(u.hostname))) {
    return tiktokResult;
  }
  if (candidates.some((u) => isAllowedInstagramHost(u.hostname))) {
    return instagramResult;
  }
  if (candidates.some((u) => isAllowedXHost(u.hostname))) {
    return xResult;
  }

  return {
    ok: false,
    code: "INVALID_URL",
    message: "Link tidak didukung. Gunakan link TikTok, Instagram, atau X publik.",
  };
}
