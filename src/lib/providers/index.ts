import type { DownloadFormat, DownloadPlatform, VideoQuality } from "@/lib/db";
import type { AppErrorCode } from "@/lib/errors";
import { detectPlatformInput } from "@/lib/platforms";
import type { VideoInfo } from "@/types/video";
import { getPublicInstagramInfo, resolveInstagramStream } from "./instagram";
import {
  ALLOWED_IMAGE_MIME_TYPES,
  cancelBodyQuietly,
  createByteLimitedStream,
  fetchWithSafeRedirects,
  getMediaReferer,
  isAllowedImageProxyHost,
  isAllowedMediaHost,
  isPrivateOrLocalHost,
  isXMediaUrl,
  needsImageProxy,
  toDisplayThumbnailUrl,
} from "./security";
import {
  getConfiguredTikTokProviderHost,
  getPublicTikTokInfo,
  resolveTikTokStream,
} from "./tiktok";
import type { ResolvedDownloadStream } from "./types";
import { getPublicXInfo, resolveXStream } from "./x";

export {
  ALLOWED_IMAGE_MIME_TYPES,
  cancelBodyQuietly,
  createByteLimitedStream,
  fetchWithSafeRedirects,
  getConfiguredTikTokProviderHost,
  getMediaReferer,
  isAllowedImageProxyHost,
  isAllowedMediaHost,
  isPrivateOrLocalHost,
  isXMediaUrl,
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
      detected.igKind
    );
  }

  if (detected.platform === "x") {
    return getPublicXInfo(
      detected.normalizedUrl,
      detected.videoCode,
      detected.isShortLink,
      detected.xKind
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
      slideIndex,
      format
    );
  }

  if (detected.platform === "x") {
    return resolveXStream(
      detected.normalizedUrl,
      detected.videoCode,
      detected.isShortLink,
      detected.xKind,
      format,
      quality,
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
