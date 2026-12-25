import type { Platform } from "./app-config";
import type { AppErrorCode } from "./errors";
import {
  isAllowedInstagramHost,
  parseInstagramInput,
  type InstagramInputKind,
} from "./instagram";
import { isAllowedTikTokHost, parseTikTokUrl } from "./tiktok";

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
      username?: string;
      storyId?: string;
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
      message: "Tempel link TikTok, Instagram, atau ketik @username dulu.",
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
      username: instagramResult.username,
      storyId: instagramResult.storyId,
    };
  }

  const candidates = extractCandidateUrls(trimmed);
  if (candidates.some((u) => isAllowedTikTokHost(u.hostname))) {
    return tiktokResult;
  }
  if (
    candidates.some((u) => isAllowedInstagramHost(u.hostname)) ||
    trimmed.startsWith("@")
  ) {
    return instagramResult;
  }

  return {
    ok: false,
    code: "INVALID_URL",
    message:
      "Link tidak didukung. Saat ini mendukung TikTok dan Instagram (atau @username untuk IG Story).",
  };
}
