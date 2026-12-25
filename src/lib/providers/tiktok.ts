import type { DownloadFormat, VideoQuality } from "@/lib/db";
import { ERROR_MESSAGES, type AppErrorCode } from "@/lib/errors";
import { isAllowedTikTokHost, parseTikTokUrl } from "@/lib/tiktok";
import type { MediaSlide, VideoInfo, VideoOption } from "@/types/video";
import {
  cancelBodyQuietly,
  isAllowedMediaHost,
  toDisplayThumbnailUrl,
} from "./security";
import type {
  ProviderResolveResult,
  ResolvedDownloadStream,
  ResolvedStreamEntry,
} from "./types";

const DEFAULT_PROVIDER_URL = "https://www.tikwm.com/api/";
const MAX_REDIRECT_HOPS = 5;
const REDIRECT_TIMEOUT_MS = 8_000;
const PROVIDER_TIMEOUT_MS = 12_000;
const UNAVAILABLE_REASON = "Tidak tersedia untuk video ini";
const TIKTOK_REFERER = "https://www.tiktok.com/";

function getProviderUrl(): string {
  const configured = process.env.TIKTOK_PROVIDER_URL?.trim();
  return configured || DEFAULT_PROVIDER_URL;
}

export function getConfiguredTikTokProviderHost(): string | null {
  try {
    return new URL(getProviderUrl()).hostname.toLowerCase();
  } catch {
    return null;
  }
}

function absolutizeProviderMediaUrl(rawUrl: unknown): string | null {
  if (typeof rawUrl !== "string" || !rawUrl.trim()) {
    return null;
  }
  const value = rawUrl.trim();
  if (value.startsWith("/")) {
    try {
      const origin = new URL(getProviderUrl()).origin;
      return `${origin}${value}`;
    } catch {
      return null;
    }
  }
  return value;
}

export async function resolveTikTokShortLink(
  initialUrl: string,
  initialCode: string
): Promise<
  | {
      ok: true;
      resolvedUrl: string;
      videoCode: string;
      contentType?: "video" | "photo" | "story";
    }
  | { ok: false; code: AppErrorCode; message: string }
> {
  let currentUrl = initialUrl;

  for (let hop = 0; hop < MAX_REDIRECT_HOPS; hop += 1) {
    let response: Response;
    try {
      response = await fetch(currentUrl, {
        method: "HEAD",
        redirect: "manual",
        signal: AbortSignal.timeout(REDIRECT_TIMEOUT_MS),
        headers: {
          "User-Agent": "Mozilla/5.0 (Linux; Android 13) AppleWebKit/537.36",
        },
      });
    } catch {
      return {
        ok: false,
        code: "NETWORK_ERROR",
        message: ERROR_MESSAGES.NETWORK_ERROR,
      };
    }

    if (response.status >= 300 && response.status < 400) {
      const location = response.headers.get("location");
      await cancelBodyQuietly(response);
      if (!location) {
        return {
          ok: false,
          code: "EXPIRED_SHORT_LINK",
          message: ERROR_MESSAGES.EXPIRED_SHORT_LINK,
        };
      }

      let nextUrl: URL;
      try {
        nextUrl = new URL(location, currentUrl);
      } catch {
        return {
          ok: false,
          code: "EXPIRED_SHORT_LINK",
          message: ERROR_MESSAGES.EXPIRED_SHORT_LINK,
        };
      }

      if (
        nextUrl.protocol !== "https:" ||
        nextUrl.port !== "" ||
        nextUrl.username ||
        nextUrl.password ||
        !isAllowedTikTokHost(nextUrl.hostname)
      ) {
        return {
          ok: false,
          code: "INVALID_URL",
          message: ERROR_MESSAGES.INVALID_URL,
        };
      }

      currentUrl = nextUrl.toString();
      const parsed = parseTikTokUrl(currentUrl);
      if (parsed.ok && !parsed.isShortLink) {
        return {
          ok: true,
          resolvedUrl: parsed.normalizedUrl,
          videoCode: initialCode || parsed.videoCode,
          contentType: parsed.contentType,
        };
      }
      continue;
    }

    await cancelBodyQuietly(response);
    if (response.status === 404) {
      return {
        ok: false,
        code: "EXPIRED_SHORT_LINK",
        message: ERROR_MESSAGES.EXPIRED_SHORT_LINK,
      };
    }

    break;
  }

  return {
    ok: true,
    resolvedUrl: currentUrl,
    videoCode: initialCode,
  };
}

function buildMockSvgThumbnail(label: string, accent = "#0F6E6E"): string {
  const safe = label.replace(/[<>&"']/g, "");
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="168" height="224" viewBox="0 0 168 224"><rect width="168" height="224" fill="${accent}"/><rect x="14" y="14" width="140" height="196" rx="10" fill="#18181B" fill-opacity="0.22"/><text x="84" y="108" font-family="sans-serif" font-size="14" font-weight="600" fill="#FFFFFF" text-anchor="middle">${safe}</text><text x="84" y="130" font-family="sans-serif" font-size="11" fill="#F4F3EE" text-anchor="middle">Pratinjau Lokal</text></svg>`;
  return `data:image/svg+xml;charset=UTF-8,${encodeURIComponent(svg)}`;
}

function buildMockTikTok(
  normalizedUrl: string,
  videoCode: string,
  contentType?: "video" | "photo" | "story"
): ProviderResolveResult {
  const lower = videoCode.toLowerCase();

  if (lower.includes("privat")) {
    return {
      ok: false,
      code: "PRIVATE_VIDEO",
      message: ERROR_MESSAGES.PRIVATE_VIDEO,
    };
  }
  if (lower.includes("hapus")) {
    return {
      ok: false,
      code: "VIDEO_NOT_FOUND",
      message: ERROR_MESSAGES.VIDEO_NOT_FOUND,
    };
  }
  if (lower.includes("wilayah")) {
    return {
      ok: false,
      code: "REGION_RESTRICTED",
      message: ERROR_MESSAGES.REGION_RESTRICTED,
    };
  }
  if (lower.includes("jaringan")) {
    return {
      ok: false,
      code: "NETWORK_ERROR",
      message: ERROR_MESSAGES.NETWORK_ERROR,
    };
  }
  if (lower.includes("expired") || lower.includes("kedaluwarsa")) {
    return {
      ok: false,
      code: "EXPIRED_SHORT_LINK",
      message: ERROR_MESSAGES.EXPIRED_SHORT_LINK,
    };
  }

  const streamMap = new Map<string, ResolvedStreamEntry>();

  // Fixture TikTok Foto / Slideshow
  if (contentType === "photo" || lower.includes("foto")) {
    const slides: MediaSlide[] = [1, 2, 3].map((idx) => {
      streamMap.set(`slide-${idx}`, {
        url: `mock://tiktok/${videoCode}/slide-${idx}`,
        contentType: "image/jpeg",
        format: "jpg",
        mockBytes: 98_304,
        referer: TIKTOK_REFERER,
      });
      return {
        index: idx,
        type: "photo",
        thumbnail: buildMockSvgThumbnail(`Slide ${idx}`),
        format: "jpg",
        label: `Foto ${idx}`,
        estimatedSizeBytes: 98_304,
      };
    });

    streamMap.set("mp3-audio", {
      url: `mock://tiktok/${videoCode}/mp3-audio`,
      contentType: "audio/mpeg",
      format: "mp3",
      mockBytes: 262_144,
      referer: TIKTOK_REFERER,
    });

    return {
      ok: true,
      isMock: true,
      info: {
        platform: "tiktok",
        kind: "carousel",
        videoCode,
        normalizedUrl,
        title: "Koleksi foto resep sambal rumahan (3 slide)",
        creatorName: "@dapurbunda",
        thumbnail: slides[0].thumbnail,
        durationSeconds: 0,
        options: [
          {
            id: "mp3-audio",
            format: "mp3",
            quality: null,
            label: "MP3 (Audio saja)",
            available: true,
            unavailableReason: null,
            estimatedSizeBytes: 262_144,
          },
        ],
        slides,
      },
      streamMap,
    };
  }

  const only540 = lower.includes("540only");
  const isDimasSample = videoCode === "ZSabc123";
  const isStory = contentType === "story" || lower.includes("story");

  const options: VideoOption[] = [
    {
      id: "mp4-360p",
      format: "mp4",
      quality: "360p",
      label: "MP4 360p",
      available: true,
      unavailableReason: null,
      estimatedSizeBytes: 3_145_728,
    },
    {
      id: "mp4-540p",
      format: "mp4",
      quality: "540p",
      label: "MP4 540p",
      available: true,
      unavailableReason: null,
      estimatedSizeBytes: 5_242_880,
    },
    {
      id: "mp4-720p",
      format: "mp4",
      quality: "720p",
      label: "MP4 720p",
      available: !only540,
      unavailableReason: only540 ? UNAVAILABLE_REASON : null,
      estimatedSizeBytes: only540 ? null : 8_808_038,
    },
    {
      id: "mp4-1080p",
      format: "mp4",
      quality: "1080p",
      label: "MP4 1080p",
      available: !only540,
      unavailableReason: only540 ? UNAVAILABLE_REASON : null,
      estimatedSizeBytes: only540 ? null : 16_777_216,
    },
    {
      id: "mp3-audio",
      format: "mp3",
      quality: null,
      label: "MP3 (Audio saja)",
      available: true,
      unavailableReason: null,
      estimatedSizeBytes: 1_048_576,
    },
  ];

  for (const option of options) {
    if (option.available) {
      streamMap.set(option.id, {
        url: `mock://${videoCode}/${option.id}`,
        contentType: option.format === "mp3" ? "audio/mpeg" : "video/mp4",
        format: option.format,
        mockBytes: option.format === "mp3" ? 262_144 : 524_288,
        referer: TIKTOK_REFERER,
      });
    }
  }

  return {
    ok: true,
    isMock: true,
    info: {
      platform: "tiktok",
      kind: isStory ? "story" : "video",
      videoCode,
      normalizedUrl,
      title: isDimasSample
        ? "Resep sambal goreng rumahan super cepat"
        : isStory
          ? `Story TikTok ${videoCode}`
          : only540
            ? "Klip contoh resolusi maksimal 540p"
            : `Video TikTok ${videoCode}`,
      creatorName: isDimasSample ? "@dapurbunda" : "@kreator_contoh",
      thumbnail: buildMockSvgThumbnail(isDimasSample ? "@dapurbunda" : videoCode),
      durationSeconds: isDimasSample ? 45 : isStory ? 15 : 32,
      options,
      slides: [],
    },
    streamMap,
  };
}

function mapProviderErrorMessage(message: string): AppErrorCode {
  const lower = message.toLowerCase();
  if (lower.includes("private") || lower.includes("privat") || lower.includes("login")) {
    return "PRIVATE_VIDEO";
  }
  if (
    lower.includes("not found") ||
    lower.includes("deleted") ||
    lower.includes("exist") ||
    lower.includes("removed")
  ) {
    return "VIDEO_NOT_FOUND";
  }
  if (
    lower.includes("url parsing is failed") ||
    lower.includes("please check url") ||
    lower.includes("url is invalid") ||
    lower.includes("data is empty") ||
    lower.includes("unavailable")
  ) {
    return "VIDEO_UNAVAILABLE";
  }
  if (lower.includes("region") || lower.includes("country") || lower.includes("geo")) {
    return "REGION_RESTRICTED";
  }
  if (lower.includes("limit") || lower.includes("frequent") || lower.includes("busy")) {
    return "RATE_LIMITED";
  }
  return "PROVIDER_ERROR";
}

interface TikWmResponse {
  code?: number;
  msg?: string;
  data?: {
    id?: string;
    title?: string;
    duration?: number;
    cover?: string;
    origin_cover?: string;
    play?: string;
    size?: number;
    hdplay?: string;
    hd_size?: number;
    music?: string;
    images?: string[];
    author?: {
      unique_id?: string;
      nickname?: string;
    };
  };
}

async function fetchTikWmMetadata(
  targetUrl: string,
  videoCode: string,
  contentType?: "video" | "photo" | "story"
): Promise<ProviderResolveResult> {
  if (process.env.TIKTOK_PROVIDER_MODE === "mock") {
    return buildMockTikTok(targetUrl, videoCode, contentType);
  }

  const endpoint = new URL(getProviderUrl());
  endpoint.searchParams.set("url", targetUrl);
  endpoint.searchParams.set("hd", "1");

  const headers: Record<string, string> = {
    Accept: "application/json",
    "User-Agent": "MediaDownloader/1.0",
  };

  const apiKey = process.env.TIKTOK_PROVIDER_KEY?.trim();
  if (apiKey) {
    headers["X-API-Key"] = apiKey;
    headers["X-RapidAPI-Key"] = apiKey;
  }

  let response: Response;
  try {
    response = await fetch(endpoint.toString(), {
      method: "GET",
      headers,
      cache: "no-store",
      signal: AbortSignal.timeout(PROVIDER_TIMEOUT_MS),
    });
  } catch {
    return {
      ok: false,
      code: "NETWORK_ERROR",
      message: ERROR_MESSAGES.NETWORK_ERROR,
    };
  }

  if (response.status === 429) {
    return {
      ok: false,
      code: "RATE_LIMITED",
      message: ERROR_MESSAGES.RATE_LIMITED,
    };
  }
  if (response.status === 404) {
    return {
      ok: false,
      code: "VIDEO_NOT_FOUND",
      message: ERROR_MESSAGES.VIDEO_NOT_FOUND,
    };
  }
  if (response.status === 403) {
    return {
      ok: false,
      code: "PRIVATE_VIDEO",
      message: ERROR_MESSAGES.PRIVATE_VIDEO,
    };
  }
  if (!response.ok) {
    return {
      ok: false,
      code: "PROVIDER_ERROR",
      message: ERROR_MESSAGES.PROVIDER_ERROR,
    };
  }

  let payload: TikWmResponse;
  try {
    payload = (await response.json()) as TikWmResponse;
  } catch {
    return {
      ok: false,
      code: "PROVIDER_ERROR",
      message: ERROR_MESSAGES.PROVIDER_ERROR,
    };
  }

  if (payload.code !== 0 || !payload.data) {
    const code = mapProviderErrorMessage(payload.msg ?? "");
    return {
      ok: false,
      code,
      message: ERROR_MESSAGES[code],
    };
  }

  const data = payload.data;
  const providerHost = getConfiguredTikTokProviderHost();
  const streamMap = new Map<string, ResolvedStreamEntry>();

  const handle = data.author?.unique_id?.trim();
  const creatorName = handle
    ? handle.startsWith("@")
      ? handle
      : `@${handle}`
    : data.author?.nickname?.trim() || "@kreator";

  const durationSeconds =
    typeof data.duration === "number" && data.duration >= 0
      ? Math.round(data.duration)
      : 0;

  const musicUrl = absolutizeProviderMediaUrl(data.music);
  const safeMusicUrl =
    musicUrl && isAllowedMediaHost(musicUrl, providerHost) ? musicUrl : null;

  // Dukungan TikTok Foto / Slideshow (/photo/)
  const rawImages = Array.isArray(data.images) ? data.images : [];
  const safeImages = rawImages
    .map((img) => absolutizeProviderMediaUrl(img))
    .filter(
      (img): img is string => Boolean(img && isAllowedMediaHost(img, providerHost))
    );

  if (safeImages.length > 0) {
    const slides: MediaSlide[] = safeImages.map((imageUrl, idx) => {
      const slideNumber = idx + 1;
      streamMap.set(`slide-${slideNumber}`, {
        url: imageUrl,
        contentType: "image/jpeg",
        format: "jpg",
        referer: TIKTOK_REFERER,
      });
      return {
        index: slideNumber,
        type: "photo",
        thumbnail: imageUrl,
        format: "jpg",
        label: `Foto ${slideNumber}`,
        estimatedSizeBytes: null,
      };
    });

    const options: VideoOption[] = [];
    if (safeMusicUrl) {
      streamMap.set("mp3-audio", {
        url: safeMusicUrl,
        contentType: "audio/mpeg",
        format: "mp3",
        referer: TIKTOK_REFERER,
      });
      options.push({
        id: "mp3-audio",
        format: "mp3",
        quality: null,
        label: "MP3 (Audio saja)",
        available: true,
        unavailableReason: null,
        estimatedSizeBytes: Math.max(256_000, durationSeconds * 16_000),
      });
    }

    const rawCoverUrl =
      absolutizeProviderMediaUrl(data.cover) ??
      absolutizeProviderMediaUrl(data.origin_cover);
    const coverUrl = rawCoverUrl
      ? toDisplayThumbnailUrl(rawCoverUrl, providerHost) || safeImages[0]
      : safeImages[0];

    return {
      ok: true,
      isMock: false,
      info: {
        platform: "tiktok",
        kind:
          contentType === "story"
            ? "story"
            : slides.length > 1
              ? "carousel"
              : "photo",
        videoCode,
        normalizedUrl: targetUrl,
        title: data.title?.trim() || `Foto TikTok ${videoCode}`,
        creatorName,
        thumbnail: coverUrl,
        durationSeconds,
        options,
        slides,
      },
      streamMap,
    };
  }

  // Jangan gunakan wmplay (versi berwatermark).
  const playUrl = absolutizeProviderMediaUrl(data.play);
  const hdPlayUrl = absolutizeProviderMediaUrl(data.hdplay);
  const safePlayUrl =
    playUrl && isAllowedMediaHost(playUrl, providerHost) ? playUrl : null;
  const safeHdUrl =
    hdPlayUrl && isAllowedMediaHost(hdPlayUrl, providerHost) ? hdPlayUrl : null;

  if (!safePlayUrl && !safeHdUrl && !safeMusicUrl) {
    return {
      ok: false,
      code: "PROVIDER_ERROR",
      message: ERROR_MESSAGES.PROVIDER_ERROR,
    };
  }

  const sdSize = typeof data.size === "number" && data.size > 0 ? data.size : null;
  const hdSize =
    typeof data.hd_size === "number" && data.hd_size > 0 ? data.hd_size : null;

  const options: VideoOption[] = [];
  const standardUrl = safePlayUrl ?? safeHdUrl;
  if (standardUrl) {
    streamMap.set("mp4-720p", {
      url: standardUrl,
      contentType: "video/mp4",
      format: "mp4",
      referer: TIKTOK_REFERER,
    });
    options.push({
      id: "mp4-720p",
      format: "mp4",
      quality: "720p",
      label: "MP4 Standar",
      available: true,
      unavailableReason: null,
      estimatedSizeBytes: safePlayUrl ? (sdSize ?? hdSize) : hdSize,
    });
  }

  const hasDistinctHd = Boolean(safeHdUrl && safeHdUrl !== safePlayUrl);
  if (hasDistinctHd && safeHdUrl) {
    streamMap.set("mp4-1080p", {
      url: safeHdUrl,
      contentType: "video/mp4",
      format: "mp4",
      referer: TIKTOK_REFERER,
    });
    options.push({
      id: "mp4-1080p",
      format: "mp4",
      quality: "1080p",
      label: "MP4 HD",
      available: true,
      unavailableReason: null,
      estimatedSizeBytes: hdSize,
    });
  } else {
    options.push({
      id: "mp4-1080p",
      format: "mp4",
      quality: "1080p",
      label: "MP4 HD",
      available: false,
      unavailableReason: UNAVAILABLE_REASON,
      estimatedSizeBytes: null,
    });
  }

  if (safeMusicUrl) {
    streamMap.set("mp3-audio", {
      url: safeMusicUrl,
      contentType: "audio/mpeg",
      format: "mp3",
      referer: TIKTOK_REFERER,
    });
  }

  options.push({
    id: "mp3-audio",
    format: "mp3",
    quality: null,
    label: "MP3 (Audio saja)",
    available: Boolean(safeMusicUrl),
    unavailableReason: safeMusicUrl ? null : UNAVAILABLE_REASON,
    estimatedSizeBytes: safeMusicUrl
      ? Math.max(256_000, durationSeconds * 16_000)
      : null,
  });

  const rawThumbnail =
    absolutizeProviderMediaUrl(data.cover) ??
    absolutizeProviderMediaUrl(data.origin_cover) ??
    "";
  const thumbnail = rawThumbnail
    ? toDisplayThumbnailUrl(rawThumbnail, providerHost)
    : "";

  return {
    ok: true,
    isMock: false,
    info: {
      platform: "tiktok",
      kind: contentType === "story" ? "story" : "video",
      videoCode,
      normalizedUrl: targetUrl,
      title: data.title?.trim() || `Video TikTok ${videoCode}`,
      creatorName,
      thumbnail,
      durationSeconds,
      options,
      slides: [],
      ...(safePlayUrl ? { previewVideoUrl: safePlayUrl } : {}),
    },
    streamMap,
  };
}

export async function resolveTikTok(
  normalizedUrl: string,
  videoCode: string,
  isShortLink: boolean,
  contentType?: "video" | "photo" | "story"
): Promise<ProviderResolveResult> {
  if (process.env.TIKTOK_PROVIDER_MODE === "mock") {
    return buildMockTikTok(normalizedUrl, videoCode, contentType);
  }

  let targetUrl = normalizedUrl;
  let effectiveCode = videoCode;
  let effectiveType = contentType;

  if (isShortLink) {
    const redirected = await resolveTikTokShortLink(normalizedUrl, videoCode);
    if (!redirected.ok) {
      return redirected;
    }
    targetUrl = redirected.resolvedUrl;
    effectiveCode = redirected.videoCode;
    effectiveType = redirected.contentType ?? contentType;
  }

  return fetchTikWmMetadata(targetUrl, effectiveCode, effectiveType);
}

export async function getPublicTikTokInfo(
  normalizedUrl: string,
  videoCode: string,
  isShortLink: boolean,
  contentType?: "video" | "photo" | "story"
): Promise<
  | { ok: true; data: VideoInfo }
  | { ok: false; code: AppErrorCode; message: string }
> {
  const result = await resolveTikTok(
    normalizedUrl,
    videoCode,
    isShortLink,
    contentType
  );
  if (!result.ok) {
    return result;
  }
  return { ok: true, data: result.info };
}

export async function resolveTikTokStream(
  normalizedUrl: string,
  videoCode: string,
  isShortLink: boolean,
  format: DownloadFormat,
  quality: VideoQuality | null,
  slideIndex?: number | null,
  contentType?: "video" | "photo" | "story"
): Promise<ResolvedDownloadStream> {
  const result = await resolveTikTok(
    normalizedUrl,
    videoCode,
    isShortLink,
    contentType
  );
  if (!result.ok) {
    return result;
  }

  const key =
    typeof slideIndex === "number" && slideIndex >= 1
      ? `slide-${slideIndex}`
      : format === "mp3"
        ? "mp3-audio"
        : `mp4-${quality ?? "720p"}`;

  const entry = result.streamMap.get(key);
  if (!entry) {
    return {
      ok: false,
      code: "VIDEO_NOT_FOUND",
      message:
        typeof slideIndex === "number"
          ? `Slide ${slideIndex} tidak ditemukan untuk postingan TikTok ini.`
          : format === "mp3"
            ? "Audio MP3 tidak tersedia untuk video ini."
            : `Kualitas ${quality ?? "720p"} tidak tersedia untuk video ini.`,
    };
  }

  return {
    ok: true,
    isMock: result.isMock,
    platform: "tiktok",
    mediaUrl: entry.url,
    mockBytes: entry.mockBytes ?? 524_288,
    videoCode: result.info.videoCode,
    contentType: entry.contentType,
    format: entry.format,
    referer: entry.referer,
  };
}
