import type { DownloadFormat, VideoQuality } from "@/lib/db";
import { ERROR_MESSAGES, type AppErrorCode } from "@/lib/errors";
import { isAllowedXRedirectHost, parseXInput, type XInputKind } from "@/lib/x";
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

const X_REFERER = "https://x.com/";
const MAX_REDIRECT_HOPS = 5;
const TIMEOUT_MS = 12_000;
const QUALITY_ORDER_DESC: readonly VideoQuality[] = [
  "1080p",
  "720p",
  "540p",
  "360p",
];

function isMockMode(): boolean {
  return (
    process.env.X_PROVIDER_MODE === "mock" ||
    process.env.TIKTOK_PROVIDER_MODE === "mock"
  );
}

function buildMockSvgThumbnail(label: string): string {
  const safe = label.replace(/[<>&"']/g, "");
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="168" height="210" viewBox="0 0 168 210"><rect width="168" height="210" fill="#18181B"/><rect x="14" y="14" width="140" height="182" rx="10" fill="#0F6E6E" fill-opacity="0.45"/><text x="84" y="100" font-family="sans-serif" font-size="14" font-weight="600" fill="#FFFFFF" text-anchor="middle">${safe}</text><text x="84" y="122" font-family="sans-serif" font-size="11" fill="#F4F3EE" text-anchor="middle">X Lokal</text></svg>`;
  return `data:image/svg+xml;charset=UTF-8,${encodeURIComponent(svg)}`;
}

function buildMockX(normalizedUrl: string, tweetId: string): ProviderResolveResult {
  const lower = tweetId.toLowerCase();

  if (lower.includes("privat")) {
    return {
      ok: false,
      code: "PRIVATE_VIDEO",
      message: "Post X ini berasal dari akun yang dilindungi (privat) sehingga tidak bisa diunduh.",
    };
  }
  if (lower.includes("hapus")) {
    return {
      ok: false,
      code: "VIDEO_NOT_FOUND",
      message: "Post X tidak ditemukan atau sudah dihapus.",
    };
  }
  if (lower.includes("teks")) {
    return {
      ok: false,
      code: "VIDEO_UNAVAILABLE",
      message: "Post X ini tidak memiliki video, GIF, atau foto yang bisa diunduh.",
    };
  }

  const streamMap = new Map<string, ResolvedStreamEntry>();

  if (lower.includes("gif")) {
    const thumb = buildMockSvgThumbnail("GIF X");
    streamMap.set("slide-1", {
      url: `mock://x/${tweetId}/slide-1`,
      contentType: "video/mp4",
      format: "mp4",
      mockBytes: 327_680,
      referer: X_REFERER,
    });
    return {
      ok: true,
      isMock: true,
      info: {
        platform: "x",
        kind: "video",
        videoCode: tweetId,
        normalizedUrl,
        title: `GIF X ${tweetId}`,
        creatorName: "@x_contoh",
        thumbnail: thumb,
        durationSeconds: 4,
        options: [
          {
            id: "slide-1",
            format: "mp4",
            quality: null,
            label: "GIF MP4 (Kualitas Asli)",
            available: true,
            unavailableReason: null,
            estimatedSizeBytes: 327_680,
          },
        ],
        slides: [
          {
            index: 1,
            type: "video",
            thumbnail: thumb,
            format: "mp4",
            label: "GIF MP4",
            durationSeconds: 4,
            estimatedSizeBytes: 327_680,
          },
        ],
      },
      streamMap,
    };
  }

  if (lower.includes("multi") || lower.includes("carousel")) {
    const slides: MediaSlide[] = [
      {
        index: 1,
        type: "photo",
        thumbnail: buildMockSvgThumbnail("Foto 1"),
        format: "jpg",
        label: "Foto 1",
        estimatedSizeBytes: 122_880,
      },
      {
        index: 2,
        type: "video",
        thumbnail: buildMockSvgThumbnail("Video 2"),
        format: "mp4",
        label: "Video 2",
        durationSeconds: 12,
        estimatedSizeBytes: 491_520,
      },
    ];
    for (const slide of slides) {
      streamMap.set(`slide-${slide.index}`, {
        url: `mock://x/${tweetId}/slide-${slide.index}`,
        contentType: slide.type === "video" ? "video/mp4" : "image/jpeg",
        format: slide.format,
        mockBytes: slide.estimatedSizeBytes ?? 122_880,
        referer: X_REFERER,
      });
    }
    return {
      ok: true,
      isMock: true,
      info: {
        platform: "x",
        kind: "carousel",
        videoCode: tweetId,
        normalizedUrl,
        title: `Post multi-media X ${tweetId}`,
        creatorName: "@x_contoh",
        thumbnail: slides[0].thumbnail,
        durationSeconds: 0,
        options: [],
        slides,
      },
      streamMap,
    };
  }

  const qualities: VideoQuality[] = ["360p", "720p", "1080p"];
  const options: VideoOption[] = qualities.map((quality) => {
    const size =
      quality === "1080p" ? 1_048_576 : quality === "720p" ? 524_288 : 262_144;
    streamMap.set(`mp4-${quality}`, {
      url: `mock://x/${tweetId}/mp4-${quality}`,
      contentType: "video/mp4",
      format: "mp4",
      mockBytes: size,
      referer: X_REFERER,
    });
    return {
      id: `mp4-${quality}`,
      format: "mp4",
      quality,
      label: `MP4 ${quality}`,
      available: true,
      unavailableReason: null,
      estimatedSizeBytes: size,
    };
  });

  return {
    ok: true,
    isMock: true,
    info: {
      platform: "x",
      kind: "video",
      videoCode: tweetId,
      normalizedUrl,
      title: `Video X ${tweetId}`,
      creatorName: "@x_contoh",
      thumbnail: buildMockSvgThumbnail("Video X"),
      durationSeconds: 28,
      options,
      slides: [],
    },
    streamMap,
  };
}

async function resolveXShortLink(
  initialUrl: string
): Promise<
  | {
      ok: true;
      tweetId: string;
      normalizedUrl: string;
    }
  | { ok: false; code: AppErrorCode; message: string }
> {
  let currentUrl = initialUrl;

  for (let hop = 0; hop < MAX_REDIRECT_HOPS; hop += 1) {
    let response: Response;
    try {
      response = await fetch(currentUrl, {
        method: "GET",
        redirect: "manual",
        signal: AbortSignal.timeout(8_000),
        headers: {
          "User-Agent": "Stash/1.0",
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
        break;
      }

      let nextUrl: URL;
      try {
        nextUrl = new URL(location, currentUrl);
      } catch {
        break;
      }

      if (
        nextUrl.protocol !== "https:" ||
        nextUrl.port !== "" ||
        nextUrl.username ||
        nextUrl.password ||
        !isAllowedXRedirectHost(nextUrl.hostname)
      ) {
        return {
          ok: false,
          code: "INVALID_URL",
          message: "Link pendek t.co tidak mengarah ke post X yang valid.",
        };
      }

      currentUrl = nextUrl.toString();
      const parsed = parseXInput(currentUrl);
      if (parsed.ok && !parsed.isShortLink) {
        return {
          ok: true,
          tweetId: parsed.tweetId,
          normalizedUrl: parsed.normalizedUrl,
        };
      }
      continue;
    }

    await cancelBodyQuietly(response);
    break;
  }

  return {
    ok: false,
    code: "EXPIRED_SHORT_LINK",
    message:
      "Link pendek t.co tidak mengarah ke post X yang bisa dibuka. Salin link penuh post X.",
  };
}

function qualityFromDimensions(width: number, height: number): VideoQuality {
  const minDim = Math.min(width, height);
  if (minDim >= 1000) return "1080p";
  if (minDim >= 640) return "720p";
  if (minDim >= 440) return "540p";
  return "360p";
}

function inferQualityFromUrl(
  urlString: string,
  fallbackWidth?: number,
  fallbackHeight?: number
): VideoQuality {
  const match = urlString.match(/\/(\d{2,5})x(\d{2,5})\//);
  if (match?.[1] && match?.[2]) {
    return qualityFromDimensions(Number(match[1]), Number(match[2]));
  }
  if (fallbackWidth && fallbackHeight) {
    return qualityFromDimensions(fallbackWidth, fallbackHeight);
  }
  return "720p";
}

interface FxVideoVariant {
  url?: string;
  bitrate?: number;
  content_type?: string;
  container?: string;
}

interface FxMediaItem {
  id?: string;
  url?: string;
  thumbnail_url?: string;
  duration?: number;
  width?: number;
  height?: number;
  type?: string;
  variants?: FxVideoVariant[];
  formats?: FxVideoVariant[];
}

interface FxTweet {
  id?: string;
  text?: string;
  author?: {
    screen_name?: string;
    name?: string;
    protected?: boolean;
  };
  media?: {
    all?: FxMediaItem[];
    videos?: FxMediaItem[];
    photos?: FxMediaItem[];
  };
  quote?: FxTweet;
}

interface FxResponse {
  code?: number;
  message?: string;
  tweet?: FxTweet;
}

interface LayerOutcome {
  result: ProviderResolveResult;
  retryable: boolean;
}

function isMp4Candidate(variant: FxVideoVariant): boolean {
  if (!variant.url || !isAllowedMediaHost(variant.url)) return false;
  const ct = (variant.content_type ?? "").toLowerCase();
  const container = (variant.container ?? "").toLowerCase();
  if (ct === "video/mp4" || container === "mp4") return true;
  if (ct.includes("mpegurl") || container === "m3u8") return false;
  return /\.mp4(?:\?|$)/i.test(variant.url);
}

function collectFxVideoQualities(
  item: FxMediaItem
): Map<VideoQuality, { url: string; bitrate: number }> {
  const buckets = new Map<VideoQuality, { url: string; bitrate: number }>();
  const rawList: FxVideoVariant[] = [
    ...(Array.isArray(item.variants) ? item.variants : []),
    ...(Array.isArray(item.formats) ? item.formats : []),
  ];

  if (item.url && isAllowedMediaHost(item.url) && /\.mp4(?:\?|$)/i.test(item.url)) {
    rawList.push({
      url: item.url,
      bitrate: 1,
      content_type: "video/mp4",
    });
  }

  for (const variant of rawList) {
    if (!isMp4Candidate(variant) || !variant.url) continue;
    const quality = inferQualityFromUrl(variant.url, item.width, item.height);
    const bitrate = typeof variant.bitrate === "number" ? variant.bitrate : 0;
    const existing = buckets.get(quality);
    if (!existing || bitrate >= existing.bitrate) {
      buckets.set(quality, { url: variant.url, bitrate });
    }
  }

  return buckets;
}

function pickBestVideoUrlFromBuckets(
  buckets: Map<VideoQuality, { url: string; bitrate: number }>
): string | null {
  for (const quality of QUALITY_ORDER_DESC) {
    const entry = buckets.get(quality);
    if (entry) return entry.url;
  }
  return null;
}

function pickLightestVideoUrlFromBuckets(
  buckets: Map<VideoQuality, { url: string; bitrate: number }>
): string | null {
  for (const quality of ["360p", "540p", "720p", "1080p"] as const) {
    const entry = buckets.get(quality);
    if (entry) return entry.url;
  }
  return null;
}

function getFxMediaList(tweet?: FxTweet | null): FxMediaItem[] {
  if (!tweet?.media) return [];
  if (Array.isArray(tweet.media.all) && tweet.media.all.length > 0) {
    return tweet.media.all;
  }
  return [
    ...(Array.isArray(tweet.media.videos) ? tweet.media.videos : []),
    ...(Array.isArray(tweet.media.photos) ? tweet.media.photos : []),
  ];
}

function formatXHandle(screenName?: string, name?: string): string {
  const clean = screenName?.trim().replace(/^@/, "");
  if (clean) return `@${clean}`;
  return name?.trim() || "@x";
}

function formatXTitle(text: string | undefined, fallback: string): string {
  const cleaned = (text ?? "")
    .replace(/https:\/\/t\.co\/[A-Za-z0-9]+/gi, "")
    .replace(/\s+/g, " ")
    .trim();
  return cleaned || fallback;
}

async function fetchFxTwitter(
  tweetId: string,
  normalizedUrl: string
): Promise<LayerOutcome> {
  let response: Response;
  try {
    response = await fetch(
      `https://api.fxtwitter.com/i/status/${encodeURIComponent(tweetId)}`,
      {
        method: "GET",
        headers: {
          Accept: "application/json",
          "User-Agent": "Stash/1.0",
        },
        cache: "no-store",
        signal: AbortSignal.timeout(TIMEOUT_MS),
      }
    );
  } catch {
    return {
      retryable: true,
      result: {
        ok: false,
        code: "NETWORK_ERROR",
        message: ERROR_MESSAGES.NETWORK_ERROR,
      },
    };
  }

  if (response.status === 404) {
    await cancelBodyQuietly(response);
    return {
      retryable: false,
      result: {
        ok: false,
        code: "VIDEO_NOT_FOUND",
        message: "Post X tidak ditemukan atau sudah dihapus.",
      },
    };
  }
  if (response.status === 401 || response.status === 403) {
    await cancelBodyQuietly(response);
    return {
      retryable: false,
      result: {
        ok: false,
        code: "PRIVATE_VIDEO",
        message:
          "Post X ini tidak bisa diakses (mungkin akun privat atau dibatasi login).",
      },
    };
  }
  if (response.status === 429) {
    await cancelBodyQuietly(response);
    return {
      retryable: true,
      result: {
        ok: false,
        code: "RATE_LIMITED",
        message: ERROR_MESSAGES.RATE_LIMITED,
      },
    };
  }
  if (!response.ok) {
    await cancelBodyQuietly(response);
    return {
      retryable: true,
      result: {
        ok: false,
        code: "PROVIDER_ERROR",
        message: ERROR_MESSAGES.PROVIDER_ERROR,
      },
    };
  }

  let payload: FxResponse;
  try {
    payload = (await response.json()) as FxResponse;
  } catch {
    return {
      retryable: true,
      result: {
        ok: false,
        code: "PROVIDER_ERROR",
        message: ERROR_MESSAGES.PROVIDER_ERROR,
      },
    };
  }

  const tweet = payload.tweet;
  if (!tweet) {
    return {
      retryable: false,
      result: {
        ok: false,
        code: "VIDEO_NOT_FOUND",
        message: "Post X tidak ditemukan atau sudah dihapus.",
      },
    };
  }

  if (tweet.author?.protected) {
    return {
      retryable: false,
      result: {
        ok: false,
        code: "PRIVATE_VIDEO",
        message:
          "Post X ini berasal dari akun yang dilindungi (privat) sehingga tidak bisa diunduh.",
      },
    };
  }

  let fromQuote = false;
  let mediaItems = getFxMediaList(tweet);
  let mediaSourceTweet: FxTweet = tweet;

  if (mediaItems.length === 0 && tweet.quote) {
    const quoteMedia = getFxMediaList(tweet.quote);
    if (quoteMedia.length > 0) {
      mediaItems = quoteMedia;
      mediaSourceTweet = tweet.quote;
      fromQuote = true;
    }
  }

  if (mediaItems.length === 0) {
    return {
      retryable: false,
      result: {
        ok: false,
        code: "VIDEO_UNAVAILABLE",
        message:
          "Post X ini tidak memiliki video, GIF, atau foto yang bisa diunduh.",
      },
    };
  }

  const creatorName = formatXHandle(
    tweet.author?.screen_name ?? mediaSourceTweet.author?.screen_name,
    tweet.author?.name ?? mediaSourceTweet.author?.name
  );
  const title = formatXTitle(
    tweet.text || mediaSourceTweet.text,
    `Post X ${tweetId}`
  );
  const notice = fromQuote ? "Media diambil dari post yang dikutip." : undefined;

  const streamMap = new Map<string, ResolvedStreamEntry>();

  // Video tunggal: tampilkan pilihan kualitas MP4 asli dari X.
  if (mediaItems.length === 1 && (mediaItems[0].type ?? "").toLowerCase() === "video") {
    const item = mediaItems[0];
    const buckets = collectFxVideoQualities(item);
    const options: VideoOption[] = [];

    for (const quality of (["360p", "540p", "720p", "1080p"] as const)) {
      const bucket = buckets.get(quality);
      if (!bucket) continue;
      streamMap.set(`mp4-${quality}`, {
        url: bucket.url,
        contentType: "video/mp4",
        format: "mp4",
        referer: X_REFERER,
      });
      options.push({
        id: `mp4-${quality}`,
        format: "mp4",
        quality,
        label: `MP4 ${quality}`,
        available: true,
        unavailableReason: null,
        estimatedSizeBytes: null,
      });
    }

    if (options.length === 0) {
      return {
        retryable: true,
        result: {
          ok: false,
          code: "VIDEO_UNAVAILABLE",
          message: "Video X tidak menyediakan format MP4 yang didukung.",
        },
      };
    }

    const thumb = item.thumbnail_url ? toDisplayThumbnailUrl(item.thumbnail_url) : "";
    const previewVideoUrl = pickLightestVideoUrlFromBuckets(buckets) ?? undefined;
    const durationSeconds =
      typeof item.duration === "number" && item.duration > 0
        ? Math.round(item.duration)
        : 0;

    return {
      retryable: false,
      result: {
        ok: true,
        isMock: false,
        info: {
          platform: "x",
          kind: "video",
          videoCode: tweetId,
          normalizedUrl,
          title,
          creatorName,
          thumbnail: thumb,
          durationSeconds,
          options,
          slides: [],
          ...(notice ? { notice } : {}),
          ...(previewVideoUrl ? { previewVideoUrl } : {}),
        },
        streamMap,
      },
    };
  }

  // Single GIF, single Photo, atau Multi-media (2-4 item).
  const slides: MediaSlide[] = [];
  for (const item of mediaItems) {
    const typeLower = (item.type ?? "").toLowerCase();
    const isVideoOrGif = typeLower === "video" || typeLower === "gif";

    if (isVideoOrGif) {
      const buckets = collectFxVideoQualities(item);
      const bestUrl = pickBestVideoUrlFromBuckets(buckets);
      if (!bestUrl) continue;
      const previewUrl = pickLightestVideoUrlFromBuckets(buckets) ?? bestUrl;

      const idx = slides.length + 1;
      const thumb = item.thumbnail_url
        ? toDisplayThumbnailUrl(item.thumbnail_url)
        : "";
      streamMap.set(`slide-${idx}`, {
        url: bestUrl,
        contentType: "video/mp4",
        format: "mp4",
        referer: X_REFERER,
      });
      slides.push({
        index: idx,
        type: "video",
        thumbnail: thumb,
        format: "mp4",
        label:
          typeLower === "gif"
            ? slides.length === 0 && mediaItems.length === 1
              ? "GIF MP4"
              : `GIF ${idx}`
            : `Video ${idx}`,
        durationSeconds:
          typeof item.duration === "number" && item.duration > 0
            ? Math.round(item.duration)
            : undefined,
        estimatedSizeBytes: null,
        previewVideoUrl: previewUrl,
      });
      continue;
    }

    if (typeLower === "photo" && item.url && isAllowedMediaHost(item.url)) {
      const idx = slides.length + 1;
      const thumb = toDisplayThumbnailUrl(item.url);
      streamMap.set(`slide-${idx}`, {
        url: item.url,
        contentType: "image/jpeg",
        format: "jpg",
        referer: X_REFERER,
      });
      slides.push({
        index: idx,
        type: "photo",
        thumbnail: thumb,
        format: "jpg",
        label: mediaItems.length === 1 ? "Foto JPG" : `Foto ${idx}`,
        estimatedSizeBytes: null,
      });
    }
  }

  if (slides.length === 0) {
    return {
      retryable: false,
      result: {
        ok: false,
        code: "VIDEO_UNAVAILABLE",
        message:
          "Post X ini tidak memiliki video, GIF, atau foto yang bisa diunduh.",
      },
    };
  }

  const kind =
    slides.length > 1
      ? "carousel"
      : slides[0].type === "video"
        ? "video"
        : "photo";

  return {
    retryable: false,
    result: {
      ok: true,
      isMock: false,
      info: {
        platform: "x",
        kind,
        videoCode: tweetId,
        normalizedUrl,
        title,
        creatorName,
        thumbnail: slides[0].thumbnail,
        durationSeconds: slides[0].durationSeconds ?? 0,
        options:
          slides.length === 1
            ? [
                {
                  id: "slide-1",
                  format: slides[0].format,
                  quality: null,
                  label:
                    slides[0].format === "mp4"
                      ? "Video MP4 (Kualitas Asli)"
                      : "Foto JPG (Kualitas Asli)",
                  available: true,
                  unavailableReason: null,
                  estimatedSizeBytes: null,
                },
              ]
            : [],
        slides,
        ...(notice ? { notice } : {}),
        ...(slides.length === 1 && slides[0].previewVideoUrl
          ? { previewVideoUrl: slides[0].previewVideoUrl }
          : {}),
      },
      streamMap,
    },
  };
}

interface VxMediaExtended {
  type?: string;
  url?: string;
  thumbnail_url?: string;
  duration_millis?: number;
  size?: { width?: number; height?: number };
}

interface VxResponse {
  text?: string;
  user_name?: string;
  user_screen_name?: string;
  media_extended?: VxMediaExtended[];
  qrt?: {
    text?: string;
    user_name?: string;
    user_screen_name?: string;
    media_extended?: VxMediaExtended[];
  } | null;
}

function filterRealVxMedia(items?: VxMediaExtended[]): VxMediaExtended[] {
  if (!Array.isArray(items)) return [];
  return items.filter((item) => {
    if (!item.url || !isAllowedMediaHost(item.url)) return false;
    // Abaikan gambar kartu preview link blog/berita (/card_img/).
    if (/\/card_img\//i.test(item.url)) return false;
    const t = (item.type ?? "").toLowerCase();
    return t === "video" || t === "gif" || t === "image" || t === "photo";
  });
}

async function fetchVxTwitter(
  tweetId: string,
  normalizedUrl: string
): Promise<ProviderResolveResult | null> {
  try {
    const response = await fetch(
      `https://api.vxtwitter.com/i/status/${encodeURIComponent(tweetId)}`,
      {
        method: "GET",
        headers: {
          Accept: "application/json",
          "User-Agent": "Stash/1.0",
        },
        cache: "no-store",
        signal: AbortSignal.timeout(TIMEOUT_MS),
      }
    );
    if (!response.ok) {
      await cancelBodyQuietly(response);
      return null;
    }

    const data = (await response.json()) as VxResponse;
    let fromQuote = false;
    let media = filterRealVxMedia(data.media_extended);
    let sourceText = data.text;
    let sourceScreenName = data.user_screen_name;
    let sourceUserName = data.user_name;

    if (media.length === 0 && data.qrt) {
      const qrtMedia = filterRealVxMedia(data.qrt.media_extended);
      if (qrtMedia.length > 0) {
        media = qrtMedia;
        fromQuote = true;
        if (!sourceText) sourceText = data.qrt.text;
        if (!sourceScreenName) sourceScreenName = data.qrt.user_screen_name;
        if (!sourceUserName) sourceUserName = data.qrt.user_name;
      }
    }

    if (media.length === 0) {
      return null;
    }

    const creatorName = formatXHandle(sourceScreenName, sourceUserName);
    const title = formatXTitle(sourceText, `Post X ${tweetId}`);
    const notice = fromQuote ? "Media diambil dari post yang dikutip." : undefined;
    const streamMap = new Map<string, ResolvedStreamEntry>();

    if (media.length === 1 && (media[0].type ?? "").toLowerCase() === "video") {
      const item = media[0];
      const url = item.url as string;
      const quality = inferQualityFromUrl(
        url,
        item.size?.width,
        item.size?.height
      );
      const durationSeconds =
        typeof item.duration_millis === "number" && item.duration_millis > 0
          ? Math.round(item.duration_millis / 1000)
          : 0;
      const thumb = item.thumbnail_url
        ? toDisplayThumbnailUrl(item.thumbnail_url)
        : "";

      streamMap.set(`mp4-${quality}`, {
        url,
        contentType: "video/mp4",
        format: "mp4",
        referer: X_REFERER,
      });

      return {
        ok: true,
        isMock: false,
        info: {
          platform: "x",
          kind: "video",
          videoCode: tweetId,
          normalizedUrl,
          title,
          creatorName,
          thumbnail: thumb,
          durationSeconds,
          options: [
            {
              id: `mp4-${quality}`,
              format: "mp4",
              quality,
              label: `MP4 ${quality}`,
              available: true,
              unavailableReason: null,
              estimatedSizeBytes: null,
            },
          ],
          slides: [],
          ...(notice ? { notice } : {}),
          previewVideoUrl: url,
        },
        streamMap,
      };
    }

    const slides: MediaSlide[] = [];
    for (const item of media) {
      const url = item.url as string;
      const typeLower = (item.type ?? "").toLowerCase();
      const isVideoOrGif = typeLower === "video" || typeLower === "gif";
      const idx = slides.length + 1;
      const thumb = isVideoOrGif
        ? item.thumbnail_url
          ? toDisplayThumbnailUrl(item.thumbnail_url)
          : ""
        : toDisplayThumbnailUrl(url);

      streamMap.set(`slide-${idx}`, {
        url,
        contentType: isVideoOrGif ? "video/mp4" : "image/jpeg",
        format: isVideoOrGif ? "mp4" : "jpg",
        referer: X_REFERER,
      });
      slides.push({
        index: idx,
        type: isVideoOrGif ? "video" : "photo",
        thumbnail: thumb,
        format: isVideoOrGif ? "mp4" : "jpg",
        label: isVideoOrGif
          ? typeLower === "gif"
            ? "GIF MP4"
            : `Video ${idx}`
          : media.length === 1
            ? "Foto JPG"
            : `Foto ${idx}`,
        durationSeconds:
          isVideoOrGif &&
          typeof item.duration_millis === "number" &&
          item.duration_millis > 0
            ? Math.round(item.duration_millis / 1000)
            : undefined,
        estimatedSizeBytes: null,
        ...(isVideoOrGif ? { previewVideoUrl: url } : {}),
      });
    }

    return {
      ok: true,
      isMock: false,
      info: {
        platform: "x",
        kind:
          slides.length > 1
            ? "carousel"
            : slides[0].type === "video"
              ? "video"
              : "photo",
        videoCode: tweetId,
        normalizedUrl,
        title,
        creatorName,
        thumbnail: slides[0].thumbnail,
        durationSeconds: slides[0].durationSeconds ?? 0,
        options:
          slides.length === 1
            ? [
                {
                  id: "slide-1",
                  format: slides[0].format,
                  quality: null,
                  label:
                    slides[0].format === "mp4"
                      ? "Video MP4 (Kualitas Asli)"
                      : "Foto JPG (Kualitas Asli)",
                  available: true,
                  unavailableReason: null,
                  estimatedSizeBytes: null,
                },
              ]
            : [],
        slides,
        ...(notice ? { notice } : {}),
        ...(slides.length === 1 && slides[0].previewVideoUrl
          ? { previewVideoUrl: slides[0].previewVideoUrl }
          : {}),
      },
      streamMap,
    };
  } catch {
    return null;
  }
}

export async function resolveX(
  normalizedUrl: string,
  tweetId: string,
  isShortLink: boolean,
  kind: XInputKind
): Promise<ProviderResolveResult> {
  if (isMockMode()) {
    return buildMockX(normalizedUrl, tweetId);
  }

  let targetId = tweetId;
  let targetUrl = normalizedUrl;

  if (isShortLink || kind === "short") {
    const redirected = await resolveXShortLink(normalizedUrl);
    if (!redirected.ok) {
      return redirected;
    }
    targetId = redirected.tweetId;
    targetUrl = redirected.normalizedUrl;
  }

  const primary = await fetchFxTwitter(targetId, targetUrl);
  if (primary.result.ok || !primary.retryable) {
    return primary.result;
  }

  const fallback = await fetchVxTwitter(targetId, targetUrl);
  if (fallback?.ok) {
    return fallback;
  }

  return primary.result;
}

export async function getPublicXInfo(
  normalizedUrl: string,
  tweetId: string,
  isShortLink: boolean,
  kind: XInputKind
): Promise<
  | { ok: true; data: VideoInfo }
  | { ok: false; code: AppErrorCode; message: string }
> {
  const result = await resolveX(normalizedUrl, tweetId, isShortLink, kind);
  if (!result.ok) {
    return result;
  }
  return { ok: true, data: result.info };
}

export async function resolveXStream(
  normalizedUrl: string,
  tweetId: string,
  isShortLink: boolean,
  kind: XInputKind,
  format: DownloadFormat,
  quality: VideoQuality | null,
  slideIndex?: number | null
): Promise<ResolvedDownloadStream> {
  if (format === "mp3") {
    return {
      ok: false,
      code: "INVALID_PARAMS",
      message: "Audio MP3 tidak tersedia untuk post X.",
    };
  }

  const result = await resolveX(normalizedUrl, tweetId, isShortLink, kind);
  if (!result.ok) {
    return result;
  }

  const hasExplicitSlide = typeof slideIndex === "number" && slideIndex >= 1;
  let entry: ResolvedStreamEntry | undefined;

  if (hasExplicitSlide) {
    entry = result.streamMap.get(`slide-${slideIndex}`);
    if (!entry) {
      return {
        ok: false,
        code: "VIDEO_NOT_FOUND",
        message: `Slide ${slideIndex} tidak ditemukan untuk post X ini.`,
      };
    }
  } else if (quality) {
    entry = result.streamMap.get(`mp4-${quality}`) ?? result.streamMap.get("slide-1");
    if (!entry) {
      return {
        ok: false,
        code: "VIDEO_NOT_FOUND",
        message: `Kualitas ${quality} tidak tersedia untuk video X ini.`,
      };
    }
  } else {
    entry = result.streamMap.get("slide-1");
    if (!entry) {
      for (const candidate of QUALITY_ORDER_DESC) {
        const found = result.streamMap.get(`mp4-${candidate}`);
        if (found) {
          entry = found;
          break;
        }
      }
    }
    if (!entry) {
      return {
        ok: false,
        code: "VIDEO_NOT_FOUND",
        message: "Media tidak ditemukan untuk post X ini.",
      };
    }
  }

  if (format !== entry.format) {
    return {
      ok: false,
      code: "INVALID_PARAMS",
      message: `Format ${format.toUpperCase()} tidak tersedia untuk media X ini. Gunakan ${entry.format.toUpperCase()}.`,
    };
  }

  return {
    ok: true,
    isMock: result.isMock,
    platform: "x",
    mediaUrl: entry.url,
    mockBytes: entry.mockBytes ?? 262_144,
    videoCode: result.info.videoCode,
    contentType: entry.contentType,
    format: entry.format,
    referer: entry.referer,
  };
}
