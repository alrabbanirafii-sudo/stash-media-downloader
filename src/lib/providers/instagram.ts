import type { DownloadFormat } from "@/lib/db";
import { ERROR_MESSAGES, type AppErrorCode } from "@/lib/errors";
import {
  isAllowedInstagramHost,
  parseInstagramInput,
  shortcodeToMediaId,
  type InstagramInputKind,
} from "@/lib/instagram";
import type { MediaSlide, VideoInfo } from "@/types/video";
import { isAllowedMediaHost, toDisplayThumbnailUrl } from "./security";
import type {
  ProviderResolveResult,
  ResolvedDownloadStream,
  ResolvedStreamEntry,
} from "./types";

const IG_REFERER = "https://www.instagram.com/";
const IG_APP_ID = "936619743392459";
const MAX_REDIRECT_HOPS = 5;
const TIMEOUT_MS = 12_000;

const DESKTOP_UA =
  "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36";

const EMBED_HEADERS: Record<string, string> = {
  Accept:
    "text/html,application/xhtml+xml,application/xml;q=0.9,image/avif,image/webp,image/apng,*/*;q=0.8",
  "Accept-Language": "en-GB,en;q=0.9",
  "Cache-Control": "max-age=0",
  Dnt: "1",
  "Sec-Fetch-Dest": "document",
  "Sec-Fetch-Mode": "navigate",
  "Sec-Fetch-Site": "none",
  "Sec-Fetch-User": "?1",
  "Upgrade-Insecure-Requests": "1",
  "User-Agent": DESKTOP_UA,
};

function isMockMode(): boolean {
  return (
    process.env.INSTAGRAM_PROVIDER_MODE === "mock" ||
    process.env.TIKTOK_PROVIDER_MODE === "mock"
  );
}

function getInstagramCookie(): string {
  return process.env.INSTAGRAM_COOKIE?.trim() ?? "";
}

function extractCsrfFromCookie(cookie: string): string {
  const match = cookie.match(/(?:^|;\s*)csrftoken=([^;]+)/);
  return match ? match[1].trim() : "";
}

function buildIgHeaders(cookie: string): Record<string, string> {
  const csrf = extractCsrfFromCookie(cookie);
  const headers: Record<string, string> = {
    "User-Agent": DESKTOP_UA,
    Accept: "application/json, text/plain, */*",
    "Accept-Language": "en-US,en;q=0.9",
    "x-ig-app-id": IG_APP_ID,
    Referer: IG_REFERER,
    "Sec-Fetch-Site": "same-origin",
  };
  if (csrf) {
    headers["x-csrftoken"] = csrf;
  }
  if (cookie) {
    headers["Cookie"] = cookie;
  }
  return headers;
}

function buildMockSvgThumbnail(label: string): string {
  const safe = label.replace(/[<>&"']/g, "");
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="168" height="210" viewBox="0 0 168 210"><rect width="168" height="210" fill="#1E3A5F"/><rect x="14" y="14" width="140" height="182" rx="10" fill="#0F6E6E" fill-opacity="0.45"/><text x="84" y="100" font-family="sans-serif" font-size="14" font-weight="600" fill="#FFFFFF" text-anchor="middle">${safe}</text><text x="84" y="122" font-family="sans-serif" font-size="11" fill="#F4F3EE" text-anchor="middle">Instagram Lokal</text></svg>`;
  return `data:image/svg+xml;charset=UTF-8,${encodeURIComponent(svg)}`;
}

function buildMockInstagram(
  normalizedUrl: string,
  code: string,
  kind: InstagramInputKind,
  username?: string
): ProviderResolveResult {
  const lower = code.toLowerCase();

  if (lower.includes("privat")) {
    return {
      ok: false,
      code: "PRIVATE_VIDEO",
      message: "Akun atau postingan Instagram ini privat sehingga tidak bisa diunduh.",
    };
  }
  if (lower.includes("nocookie")) {
    return {
      ok: false,
      code: "COOKIE_REQUIRED",
      message: ERROR_MESSAGES.COOKIE_REQUIRED,
    };
  }
  if (lower.includes("hapus")) {
    return {
      ok: false,
      code: "VIDEO_NOT_FOUND",
      message: "Postingan Instagram tidak ditemukan atau sudah dihapus.",
    };
  }

  const streamMap = new Map<string, ResolvedStreamEntry>();

  if (kind === "story" || kind === "stories_all" || lower.includes("story")) {
    const owner = username ? `@${username}` : "@ig_contoh";
    const slides: MediaSlide[] = [
      {
        index: 1,
        type: "photo",
        thumbnail: buildMockSvgThumbnail("Story 1"),
        format: "jpg",
        label: "Story 1 (Foto)",
        estimatedSizeBytes: 112_640,
      },
      {
        index: 2,
        type: "video",
        thumbnail: buildMockSvgThumbnail("Story 2"),
        format: "mp4",
        label: "Story 2 (Video)",
        durationSeconds: 15,
        estimatedSizeBytes: 393_216,
      },
    ];
    streamMap.set("slide-1", {
      url: `mock://instagram/${code}/slide-1`,
      contentType: "image/jpeg",
      format: "jpg",
      mockBytes: 112_640,
      referer: IG_REFERER,
    });
    streamMap.set("slide-2", {
      url: `mock://instagram/${code}/slide-2`,
      contentType: "video/mp4",
      format: "mp4",
      mockBytes: 393_216,
      referer: IG_REFERER,
    });
    return {
      ok: true,
      isMock: true,
      info: {
        platform: "instagram",
        kind: "story",
        videoCode: code,
        normalizedUrl,
        title: `Story aktif ${owner} (2 item)`,
        creatorName: owner,
        thumbnail: slides[0].thumbnail,
        durationSeconds: 0,
        options: [],
        slides,
      },
      streamMap,
    };
  }

  if (lower.includes("car") || lower.includes("carousel")) {
    const slides: MediaSlide[] = [
      {
        index: 1,
        type: "photo",
        thumbnail: buildMockSvgThumbnail("Slide 1 Foto"),
        format: "jpg",
        label: "Foto 1",
        estimatedSizeBytes: 131_072,
      },
      {
        index: 2,
        type: "video",
        thumbnail: buildMockSvgThumbnail("Slide 2 Video"),
        format: "mp4",
        label: "Video 2",
        durationSeconds: 18,
        estimatedSizeBytes: 458_752,
      },
      {
        index: 3,
        type: "photo",
        thumbnail: buildMockSvgThumbnail("Slide 3 Foto"),
        format: "jpg",
        label: "Foto 3",
        estimatedSizeBytes: 98_304,
      },
    ];
    for (const slide of slides) {
      streamMap.set(`slide-${slide.index}`, {
        url: `mock://instagram/${code}/slide-${slide.index}`,
        contentType: slide.type === "video" ? "video/mp4" : "image/jpeg",
        format: slide.format,
        mockBytes: slide.estimatedSizeBytes ?? 131_072,
        referer: IG_REFERER,
      });
    }
    return {
      ok: true,
      isMock: true,
      info: {
        platform: "instagram",
        kind: "carousel",
        videoCode: code,
        normalizedUrl,
        title: "Carousel liburan pantai (3 slide)",
        creatorName: "@ig_contoh",
        thumbnail: slides[0].thumbnail,
        durationSeconds: 0,
        options: [],
        slides,
      },
      streamMap,
    };
  }

  if (kind === "reel" || lower.includes("reel")) {
    const thumb = buildMockSvgThumbnail("Reels IG");
    streamMap.set("slide-1", {
      url: `mock://instagram/${code}/slide-1`,
      contentType: "video/mp4",
      format: "mp4",
      mockBytes: 524_288,
      referer: IG_REFERER,
    });
    return {
      ok: true,
      isMock: true,
      info: {
        platform: "instagram",
        kind: "video",
        videoCode: code,
        normalizedUrl,
        title: `Reels Instagram ${code}`,
        creatorName: "@ig_contoh",
        thumbnail: thumb,
        durationSeconds: 24,
        options: [
          {
            id: "slide-1",
            format: "mp4",
            quality: null,
            label: "Video MP4 (Kualitas Asli)",
            available: true,
            unavailableReason: null,
            estimatedSizeBytes: 524_288,
          },
        ],
        slides: [
          {
            index: 1,
            type: "video",
            thumbnail: thumb,
            format: "mp4",
            label: "Video MP4",
            durationSeconds: 24,
            estimatedSizeBytes: 524_288,
          },
        ],
      },
      streamMap,
    };
  }

  const thumb = buildMockSvgThumbnail("Foto IG");
  streamMap.set("slide-1", {
    url: `mock://instagram/${code}/slide-1`,
    contentType: "image/jpeg",
    format: "jpg",
    mockBytes: 147_456,
    referer: IG_REFERER,
  });
  return {
    ok: true,
    isMock: true,
    info: {
      platform: "instagram",
      kind: "photo",
      videoCode: code,
      normalizedUrl,
      title: `Foto Instagram ${code}`,
      creatorName: "@ig_contoh",
      thumbnail: thumb,
      durationSeconds: 0,
      options: [
        {
          id: "slide-1",
          format: "jpg",
          quality: null,
          label: "Foto JPG (Kualitas Asli)",
          available: true,
          unavailableReason: null,
          estimatedSizeBytes: 147_456,
        },
      ],
      slides: [
        {
          index: 1,
          type: "photo",
          thumbnail: thumb,
          format: "jpg",
          label: "Foto JPG",
          estimatedSizeBytes: 147_456,
        },
      ],
    },
    streamMap,
  };
}

async function resolveInstagramShareLink(
  initialUrl: string
): Promise<
  | {
      ok: true;
      kind: InstagramInputKind;
      code: string;
      normalizedUrl: string;
      username?: string;
      storyId?: string;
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
        // curl UA membuat Instagram mengirim HTTP redirect langsung daripada HTML.
        headers: {
          "User-Agent": "curl/7.88.1",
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
        (nextUrl.protocol !== "https:" && nextUrl.protocol !== "http:") ||
        !isAllowedInstagramHost(nextUrl.hostname)
      ) {
        return {
          ok: false,
          code: "INVALID_URL",
          message: "Link pendek Instagram mengarah ke domain yang tidak dikenal.",
        };
      }

      currentUrl = nextUrl.toString();
      const parsed = parseInstagramInput(currentUrl);
      if (parsed.ok && !parsed.isShortLink) {
        return {
          ok: true,
          kind: parsed.kind,
          code: parsed.code,
          normalizedUrl: parsed.normalizedUrl,
          username: parsed.username,
          storyId: parsed.storyId,
        };
      }
      continue;
    }

    break;
  }

  return {
    ok: false,
    code: "EXPIRED_SHORT_LINK",
    message:
      "Link pendek Instagram tidak bisa dibuka. Buka postingannya di Instagram, lalu salin link penuh.",
  };
}

interface EmbedShortcodeMedia {
  __typename?: string;
  shortcode?: string;
  is_video?: boolean;
  display_url?: string;
  video_url?: string;
  video_duration?: number;
  owner?: { username?: string };
  edge_media_to_caption?: {
    edges?: Array<{ node?: { text?: string } }>;
  };
  edge_sidecar_to_children?: {
    edges?: Array<{
      node?: {
        is_video?: boolean;
        display_url?: string;
        video_url?: string;
        video_duration?: number;
      };
    }>;
  };
}

function buildResultFromEmbedMedia(
  media: EmbedShortcodeMedia,
  shortcode: string,
  normalizedUrl: string
): ProviderResolveResult | null {
  const streamMap = new Map<string, ResolvedStreamEntry>();
  const slides: MediaSlide[] = [];

  const sidecarEdges = media.edge_sidecar_to_children?.edges ?? [];
  if (sidecarEdges.length > 0) {
    let idx = 0;
    for (const edge of sidecarEdges) {
      const node = edge.node;
      if (!node) continue;
      const isVideo = Boolean(node.is_video && node.video_url);
      const mediaUrl = isVideo ? node.video_url : node.display_url;
      if (!mediaUrl || !isAllowedMediaHost(mediaUrl)) continue;
      idx += 1;

      const thumbSource = node.display_url && isAllowedMediaHost(node.display_url)
        ? node.display_url
        : mediaUrl;
      streamMap.set(`slide-${idx}`, {
        url: mediaUrl,
        contentType: isVideo ? "video/mp4" : "image/jpeg",
        format: isVideo ? "mp4" : "jpg",
        referer: IG_REFERER,
      });
      slides.push({
        index: idx,
        type: isVideo ? "video" : "photo",
        thumbnail: toDisplayThumbnailUrl(thumbSource),
        format: isVideo ? "mp4" : "jpg",
        label: isVideo ? `Video ${idx}` : `Foto ${idx}`,
        durationSeconds:
          isVideo && typeof node.video_duration === "number"
            ? Math.round(node.video_duration)
            : undefined,
        estimatedSizeBytes: null,
      });
    }
  } else if (media.is_video && media.video_url && isAllowedMediaHost(media.video_url)) {
    const thumbSource =
      media.display_url && isAllowedMediaHost(media.display_url)
        ? media.display_url
        : "";
    streamMap.set("slide-1", {
      url: media.video_url,
      contentType: "video/mp4",
      format: "mp4",
      referer: IG_REFERER,
    });
    slides.push({
      index: 1,
      type: "video",
      thumbnail: toDisplayThumbnailUrl(thumbSource),
      format: "mp4",
      label: "Video MP4",
      durationSeconds:
        typeof media.video_duration === "number"
          ? Math.round(media.video_duration)
          : undefined,
      estimatedSizeBytes: null,
    });
  } else if (media.display_url && isAllowedMediaHost(media.display_url)) {
    streamMap.set("slide-1", {
      url: media.display_url,
      contentType: "image/jpeg",
      format: "jpg",
      referer: IG_REFERER,
    });
    slides.push({
      index: 1,
      type: "photo",
      thumbnail: toDisplayThumbnailUrl(media.display_url),
      format: "jpg",
      label: "Foto JPG",
      estimatedSizeBytes: null,
    });
  }

  if (slides.length === 0) {
    return null;
  }

  const caption =
    media.edge_media_to_caption?.edges?.[0]?.node?.text?.trim() ?? "";
  const owner = media.owner?.username?.trim();
  const creatorName = owner
    ? owner.startsWith("@")
      ? owner
      : `@${owner}`
    : "@instagram";

  const kind =
    slides.length > 1
      ? "carousel"
      : slides[0].type === "video"
        ? "video"
        : "photo";

  const hasVideoMissingInSidecar =
    sidecarEdges.some((edge) => edge.node?.is_video && !edge.node?.video_url);

  return {
    ok: true,
    isMock: false,
    info: {
      platform: "instagram",
      kind,
      videoCode: shortcode,
      normalizedUrl,
      title: caption || `Postingan Instagram ${shortcode}`,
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
      ...(hasVideoMissingInSidecar
        ? {
            notice:
              "Sebagian slide video dari Instagram hanya tersedia sebagai thumbnail jika belum memakai INSTAGRAM_COOKIE di .env.local.",
          }
        : {}),
    },
    streamMap,
  };
}

interface MobileMediaItem {
  code?: string;
  pk?: string | number;
  id?: string;
  video_duration?: number;
  caption?: { text?: string } | null;
  user?: { username?: string };
  video_versions?: Array<{ url?: string; width?: number; height?: number }>;
  image_versions2?: {
    candidates?: Array<{ url?: string; width?: number; height?: number }>;
  };
  carousel_media?: MobileMediaItem[];
}

function pickBestVideoUrl(item: MobileMediaItem): string | null {
  const versions = item.video_versions ?? [];
  if (versions.length === 0) return null;
  const best = versions.reduce((prev, curr) => {
    const prevArea = (prev.width ?? 0) * (prev.height ?? 0);
    const currArea = (curr.width ?? 0) * (curr.height ?? 0);
    return currArea > prevArea ? curr : prev;
  });
  return best.url && isAllowedMediaHost(best.url) ? best.url : null;
}

function pickBestImageUrl(item: MobileMediaItem): string | null {
  const candidates = item.image_versions2?.candidates ?? [];
  if (candidates.length === 0) return null;
  const best = candidates.reduce((prev, curr) => {
    const prevArea = (prev.width ?? 0) * (prev.height ?? 0);
    const currArea = (curr.width ?? 0) * (curr.height ?? 0);
    return currArea > prevArea ? curr : prev;
  });
  return best.url && isAllowedMediaHost(best.url) ? best.url : null;
}

function buildResultFromMobileItems(
  items: MobileMediaItem[],
  code: string,
  normalizedUrl: string,
  kindOverride: "post" | "story",
  fallbackCreator = "@instagram",
  fallbackTitle?: string
): ProviderResolveResult | null {
  const streamMap = new Map<string, ResolvedStreamEntry>();
  const slides: MediaSlide[] = [];

  for (const item of items) {
    const videoUrl = pickBestVideoUrl(item);
    const imageUrl = pickBestImageUrl(item);
    if (!videoUrl && !imageUrl) continue;

    const idx = slides.length + 1;
    const isVideo = Boolean(videoUrl);
    const downloadUrl = (isVideo ? videoUrl : imageUrl) as string;
    const thumbSource = imageUrl ?? downloadUrl;
    const format: DownloadFormat = isVideo ? "mp4" : "jpg";

    streamMap.set(`slide-${idx}`, {
      url: downloadUrl,
      contentType: isVideo ? "video/mp4" : "image/jpeg",
      format,
      referer: IG_REFERER,
    });

    const prefix = kindOverride === "story" ? "Story" : isVideo ? "Video" : "Foto";
    slides.push({
      index: idx,
      type: isVideo ? "video" : "photo",
      thumbnail: toDisplayThumbnailUrl(thumbSource),
      format: isVideo ? "mp4" : "jpg",
      label:
        kindOverride === "story"
          ? `${prefix} ${idx} (${isVideo ? "Video" : "Foto"})`
          : `${prefix} ${idx}`,
      durationSeconds:
        isVideo && typeof item.video_duration === "number"
          ? Math.round(item.video_duration)
          : undefined,
      estimatedSizeBytes: null,
    });
  }

  if (slides.length === 0) {
    return null;
  }

  const first = items[0];
  const creatorHandle = first?.user?.username?.trim();
  const creatorName = creatorHandle
    ? creatorHandle.startsWith("@")
      ? creatorHandle
      : `@${creatorHandle}`
    : fallbackCreator;

  const caption = first?.caption?.text?.trim();
  const computedKind =
    kindOverride === "story"
      ? "story"
      : slides.length > 1
        ? "carousel"
        : slides[0].type === "video"
          ? "video"
          : "photo";

  return {
    ok: true,
    isMock: false,
    info: {
      platform: "instagram",
      kind: computedKind,
      videoCode: code,
      normalizedUrl,
      title:
        fallbackTitle ||
        caption ||
        (kindOverride === "story"
          ? `Story aktif ${creatorName} (${slides.length} item)`
          : `Postingan Instagram ${code}`),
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
    },
    streamMap,
  };
}

function decodeHtmlEntities(input: string): string {
  return input
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#(?:x27|39);/gi, "'")
    .replace(/&#(\d+);/g, (_, num: string) => {
      const code = Number(num);
      return Number.isFinite(code) ? String.fromCodePoint(code) : _;
    })
    .replace(/&#x([0-9a-f]+);/gi, (_, hex: string) => {
      const code = parseInt(hex, 16);
      return Number.isFinite(code) ? String.fromCodePoint(code) : _;
    });
}

function buildResultFromEmbedHtml(
  html: string,
  shortcode: string,
  normalizedUrl: string
): ProviderResolveResult | null {
  if (
    /may have been removed/i.test(html) ||
    html.includes("EmbedBroken") ||
    html.includes("BrokenMedia")
  ) {
    return null;
  }

  const rawImgSrc =
    html.match(/<img[^>]*class="[^"]*EmbeddedMediaImage[^"]*"[^>]*src="([^"]+)"/i)?.[1] ??
    html.match(/<img[^>]*src="([^"]+)"[^>]*class="[^"]*EmbeddedMediaImage[^"]*"/i)?.[1];
  if (!rawImgSrc) return null;

  const imgUrl = decodeHtmlEntities(rawImgSrc).trim();
  if (!isAllowedMediaHost(imgUrl)) return null;

  const rawUsername =
    html.match(/class="UsernameText"[^>]*>([^<]+)</i)?.[1]?.trim() ?? "";
  const cleanHandle = decodeHtmlEntities(rawUsername).replace(/^@/, "").trim();
  const creatorName = cleanHandle ? `@${cleanHandle}` : "@instagram";

  const rawCaptionBlock =
    html.match(/class="Caption"[^>]*>([\s\S]*?)<\/div>/i)?.[1] ?? "";
  let caption = decodeHtmlEntities(
    rawCaptionBlock.replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim()
  );
  if (cleanHandle && caption.toLowerCase().startsWith(cleanHandle.toLowerCase())) {
    caption = caption.slice(cleanHandle.length).trim();
  }

  const thumbnail = toDisplayThumbnailUrl(imgUrl);
  const streamMap = new Map<string, ResolvedStreamEntry>();
  streamMap.set("slide-1", {
    url: imgUrl,
    contentType: "image/jpeg",
    format: "jpg",
    referer: IG_REFERER,
  });

  return {
    ok: true,
    isMock: false,
    info: {
      platform: "instagram",
      kind: "photo",
      videoCode: shortcode,
      normalizedUrl,
      title: caption || `Foto Instagram ${shortcode}`,
      creatorName,
      thumbnail,
      durationSeconds: 0,
      options: [
        {
          id: "slide-1",
          format: "jpg",
          quality: null,
          label: "Foto JPG (Kualitas Asli)",
          available: true,
          unavailableReason: null,
          estimatedSizeBytes: null,
        },
      ],
      slides: [
        {
          index: 1,
          type: "photo",
          thumbnail,
          format: "jpg",
          label: "Foto JPG",
          estimatedSizeBytes: null,
        },
      ],
    },
    streamMap,
  };
}

async function fetchEmbedPost(
  shortcode: string,
  normalizedUrl: string
): Promise<ProviderResolveResult | null> {
  try {
    const response = await fetch(
      `https://www.instagram.com/p/${encodeURIComponent(shortcode)}/embed/captioned/`,
      {
        method: "GET",
        headers: EMBED_HEADERS,
        cache: "no-store",
        signal: AbortSignal.timeout(TIMEOUT_MS),
      }
    );
    if (!response.ok) return null;

    const html = await response.text();
    const initMatch = html.match(/"init",\[\],\[(.*?)\]\],/);
    if (initMatch?.[1]) {
      try {
        const outer = JSON.parse(initMatch[1]) as { contextJSON?: string | null };
        if (outer?.contextJSON) {
          const context = JSON.parse(outer.contextJSON) as {
            gql_data?: {
              shortcode_media?: EmbedShortcodeMedia;
            };
          };
          const media = context?.gql_data?.shortcode_media;
          if (media) {
            const fromContext = buildResultFromEmbedMedia(
              media,
              shortcode,
              normalizedUrl
            );
            if (fromContext) return fromContext;
          }
        }
      } catch {
        // Lanjut ke pembacaan fallback HTML embed di bawah.
      }
    }

    return buildResultFromEmbedHtml(html, shortcode, normalizedUrl);
  } catch {
    return null;
  }
}

async function fetchCookiePost(
  shortcode: string,
  normalizedUrl: string,
  cookie: string
): Promise<ProviderResolveResult | null> {
  const mediaId = shortcodeToMediaId(shortcode);
  if (!mediaId) return null;

  try {
    const response = await fetch(
      `https://www.instagram.com/api/v1/media/${mediaId}/info/`,
      {
        method: "GET",
        headers: buildIgHeaders(cookie),
        cache: "no-store",
        signal: AbortSignal.timeout(TIMEOUT_MS),
      }
    );
    if (!response.ok) return null;

    const json = (await response.json()) as { items?: MobileMediaItem[] };
    const item = json.items?.[0];
    if (!item) return null;

    const list =
      Array.isArray(item.carousel_media) && item.carousel_media.length > 0
        ? item.carousel_media.map((child) => ({
            ...child,
            user: child.user ?? item.user,
            caption: child.caption ?? item.caption,
          }))
        : [item];

    return buildResultFromMobileItems(
      list,
      shortcode,
      normalizedUrl,
      "post"
    );
  } catch {
    return null;
  }
}

async function fetchInstagramPostOrReel(
  shortcode: string,
  normalizedUrl: string
): Promise<ProviderResolveResult> {
  const cookie = getInstagramCookie();

  // Layer 1: Halaman embed publik (tanpa cookie).
  const embedResult = await fetchEmbedPost(shortcode, normalizedUrl);
  if (embedResult?.ok) {
    // Jika ada slide video yang hilang dan cookie tersedia, coba lengkapi lewat API cookie.
    if (embedResult.info.notice && cookie) {
      const upgraded = await fetchCookiePost(shortcode, normalizedUrl, cookie);
      if (upgraded?.ok) {
        return upgraded;
      }
    }
    return embedResult;
  }

  // Layer 2: API media dengan cookie lokal jika tersedia.
  if (cookie) {
    const cookieResult = await fetchCookiePost(shortcode, normalizedUrl, cookie);
    if (cookieResult?.ok) {
      return cookieResult;
    }
  }

  return {
    ok: false,
    code: "VIDEO_UNAVAILABLE",
    message: cookie
      ? "Postingan Instagram tidak bisa diakses. Pastikan akun bersifat publik atau bisa dilihat oleh cookie kamu, belum dihapus, dan cookie masih aktif."
      : "Postingan Instagram tidak bisa diakses tanpa login. Pastikan akun dan postingannya bersifat publik dan link sudah benar.",
  };
}

async function fetchInstagramUserId(
  username: string,
  cookie: string
): Promise<{ userId: string | null; isPrivate: boolean; notFound: boolean }> {
  try {
    const response = await fetch(
      `https://www.instagram.com/api/v1/users/web_profile_info/?username=${encodeURIComponent(username)}`,
      {
        method: "GET",
        headers: buildIgHeaders(cookie),
        cache: "no-store",
        signal: AbortSignal.timeout(TIMEOUT_MS),
      }
    );
    if (response.status === 404) {
      return { userId: null, isPrivate: false, notFound: true };
    }
    if (!response.ok) {
      return { userId: null, isPrivate: false, notFound: false };
    }
    const json = (await response.json()) as {
      data?: { user?: { id?: string; is_private?: boolean } };
    };
    const user = json?.data?.user;
    return {
      userId: user?.id ?? null,
      isPrivate: Boolean(user?.is_private),
      notFound: !user,
    };
  } catch {
    return { userId: null, isPrivate: false, notFound: false };
  }
}

async function fetchInstagramStories(
  username: string,
  storyId: string | undefined,
  code: string,
  normalizedUrl: string
): Promise<ProviderResolveResult> {
  const cookie = getInstagramCookie();
  if (!cookie) {
    return {
      ok: false,
      code: "COOKIE_REQUIRED",
      message: ERROR_MESSAGES.COOKIE_REQUIRED,
    };
  }

  const profile = await fetchInstagramUserId(username, cookie);
  if (profile.notFound) {
    return {
      ok: false,
      code: "VIDEO_NOT_FOUND",
      message: `Akun Instagram @${username} tidak ditemukan.`,
    };
  }
  if (!profile.userId) {
    return {
      ok: false,
      code: "PROVIDER_ERROR",
      message:
        "Gagal membaca profil Instagram. Periksa apakah INSTAGRAM_COOKIE masih valid atau coba beberapa saat lagi.",
    };
  }

  let items: MobileMediaItem[] = [];
  try {
    const reelsRes = await fetch(
      `https://www.instagram.com/api/v1/feed/reels_media/?reel_ids=${encodeURIComponent(profile.userId)}`,
      {
        method: "GET",
        headers: buildIgHeaders(cookie),
        cache: "no-store",
        signal: AbortSignal.timeout(TIMEOUT_MS),
      }
    );
    if (reelsRes.ok) {
      const reelsJson = (await reelsRes.json()) as {
        reels_media?: Array<{ items?: MobileMediaItem[] }>;
        reels?: Record<string, { items?: MobileMediaItem[] }>;
      };
      items =
        reelsJson.reels_media?.[0]?.items ??
        reelsJson.reels?.[profile.userId]?.items ??
        [];
    }
  } catch {
    // Lanjut ke pesan kosong/gagal di bawah.
  }

  if (storyId) {
    items = items.filter((item) => {
      const pk = item.pk !== undefined ? String(item.pk) : "";
      const id = item.id ? item.id.split("_")[0] : "";
      return pk === storyId || id === storyId || item.id === storyId;
    });
  }

  if (items.length === 0) {
    return {
      ok: false,
      code: "NO_ACTIVE_STORY",
      message: profile.isPrivate
        ? `Akun @${username} bersifat privat atau belum ada story aktif dalam 24 jam terakhir.`
        : ERROR_MESSAGES.NO_ACTIVE_STORY,
    };
  }

  const built = buildResultFromMobileItems(
    items,
    code,
    normalizedUrl,
    "story",
    `@${username}`,
    storyId
      ? `Story @${username} (${storyId})`
      : `Story aktif @${username} (${items.length} item)`
  );

  if (!built) {
    return {
      ok: false,
      code: "NO_ACTIVE_STORY",
      message: ERROR_MESSAGES.NO_ACTIVE_STORY,
    };
  }

  return built;
}

export async function resolveInstagram(
  normalizedUrl: string,
  code: string,
  isShortLink: boolean,
  kind: InstagramInputKind,
  username?: string,
  storyId?: string
): Promise<ProviderResolveResult> {
  if (isMockMode()) {
    return buildMockInstagram(normalizedUrl, code, kind, username);
  }

  let targetKind = kind;
  let targetCode = code;
  let targetUrl = normalizedUrl;
  let targetUser = username;
  let targetStoryId = storyId;

  if (isShortLink || kind === "share") {
    const redirected = await resolveInstagramShareLink(normalizedUrl);
    if (!redirected.ok) {
      return redirected;
    }
    targetKind = redirected.kind;
    targetCode = redirected.code;
    targetUrl = redirected.normalizedUrl;
    targetUser = redirected.username;
    targetStoryId = redirected.storyId;
  }

  if (targetKind === "story" || targetKind === "stories_all") {
    if (!targetUser) {
      return {
        ok: false,
        code: "UNRECOGNIZED_PATH",
        message: "Username Instagram untuk story tidak ditemukan.",
      };
    }
    return fetchInstagramStories(targetUser, targetStoryId, targetCode, targetUrl);
  }

  return fetchInstagramPostOrReel(targetCode, targetUrl);
}

export async function getPublicInstagramInfo(
  normalizedUrl: string,
  code: string,
  isShortLink: boolean,
  kind: InstagramInputKind,
  username?: string,
  storyId?: string
): Promise<
  | { ok: true; data: VideoInfo }
  | { ok: false; code: AppErrorCode; message: string }
> {
  const result = await resolveInstagram(
    normalizedUrl,
    code,
    isShortLink,
    kind,
    username,
    storyId
  );
  if (!result.ok) {
    return result;
  }
  return { ok: true, data: result.info };
}

export async function resolveInstagramStream(
  normalizedUrl: string,
  code: string,
  isShortLink: boolean,
  kind: InstagramInputKind,
  username: string | undefined,
  storyId: string | undefined,
  slideIndex?: number | null
): Promise<ResolvedDownloadStream> {
  const result = await resolveInstagram(
    normalizedUrl,
    code,
    isShortLink,
    kind,
    username,
    storyId
  );
  if (!result.ok) {
    return result;
  }

  const hasExplicitSlide = typeof slideIndex === "number" && slideIndex >= 1;
  const targetIndex = hasExplicitSlide ? slideIndex : 1;
  const entry = hasExplicitSlide
    ? result.streamMap.get(`slide-${targetIndex}`)
    : (result.streamMap.get("slide-1") ?? result.streamMap.values().next().value);

  if (!entry) {
    return {
      ok: false,
      code: "VIDEO_NOT_FOUND",
      message: `Slide ${targetIndex} tidak ditemukan untuk postingan Instagram ini.`,
    };
  }

  return {
    ok: true,
    isMock: result.isMock,
    platform: "instagram",
    mediaUrl: entry.url,
    mockBytes: entry.mockBytes ?? 147_456,
    videoCode: result.info.videoCode,
    contentType: entry.contentType,
    format: entry.format,
    referer: entry.referer,
  };
}
