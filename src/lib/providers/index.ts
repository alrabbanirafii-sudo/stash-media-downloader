import type { DownloadFormat, DownloadPlatform, VideoQuality } from "@/lib/db";
import type { AppErrorCode } from "@/lib/errors";
import { detectPlatformInput } from "@/lib/platforms";
import type { VideoInfo } from "@/types/video";
import { getPublicInstagramInfo, resolveInstagramStream } from "./instagram";
import {
  getMediaReferer,
  isAllowedMediaHost,
  isPrivateOrLocalHost,
  needsImageProxy,
  toDisplayThumbnailUrl,
} from "./security";
import { getPublicTikTokInfo, resolveTikTokStream } from "./tiktok";
import type { ResolvedDownloadStream } from "./types";

export {
  getMediaReferer,
  isAllowedMediaHost,
  isPrivateOrLocalHost,
  needsImageProxy,
  toDisplayThumbnailUrl,
};

export async function getPublicMediaInfo(
  rawInput: string,
  preferredPlatform: DownloadPlatform = "tiktok"
): Promise<
  | { ok: true; data: VideoInfo }
  | { ok: false; code: AppErrorCode; message: string }
> {
  const detected = detectPlatformInput(rawInput, preferredPlatform);
  if (!detected.ok) {
    return detected;
  }

  if (detected.platform === "instagram") {
    return getPublicInstagramInfo(
      detected.normalizedUrl,
      detected.videoCode,
      detected.isShortLink,
      detected.igKind,
      detected.username,
      detected.storyId
    );
  }

  return getPublicTikTokInfo(
    detected.normalizedUrl,
    detected.videoCode,
    detected.isShortLink,
    detected.contentType
  );
}

export async function resolvePlatformMediaStream(
  rawInput: string,
  format: DownloadFormat,
  quality: VideoQuality | null,
  slideIndex?: number | null,
  preferredPlatform: DownloadPlatform = "tiktok"
): Promise<ResolvedDownloadStream> {
  const detected = detectPlatformInput(rawInput, preferredPlatform);
  if (!detected.ok) {
    return detected;
  }

  if (detected.platform === "instagram") {
    return resolveInstagramStream(
      detected.normalizedUrl,
      detected.videoCode,
      detected.isShortLink,
      detected.igKind,
      detected.username,
      detected.storyId,
      slideIndex
    );
  }

  return resolveTikTokStream(
    detected.normalizedUrl,
    detected.videoCode,
    detected.isShortLink,
    format,
    quality,
    slideIndex,
    detected.contentType
  );
}
