import type { Platform } from "./app-config";
import type { AppErrorCode } from "./errors";
import { parseInstagramInput, type InstagramInputKind } from "./instagram";
import { parseTikTokUrl } from "./tiktok";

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

export function detectPlatformInput(
  input: string,
  activePlatform: Platform = "tiktok"
): DetectedPlatformInput {
  const tiktokResult = parseTikTokUrl(input);
  const instagramResult = parseInstagramInput(input);

  if (activePlatform === "instagram") {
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
    return instagramResult;
  }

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

  if (instagramResult.ok && /^https?:\/\//i.test(input.trim())) {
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

  // Izinkan auto-deteksi link Instagram di dalam teks caption (bukan @username polos).
  if (instagramResult.ok && /https?:\/\/[^\s"'<>]+/i.test(input)) {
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

  return tiktokResult;
}
