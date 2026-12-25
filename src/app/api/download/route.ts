import type { DownloadFormat, DownloadPlatform, VideoQuality } from "@/lib/db";
import { ERROR_MESSAGES, type AppErrorCode } from "@/lib/errors";
import { buildFileName } from "@/lib/format";
import { detectPlatformInput } from "@/lib/platforms";
import {
  ALLOWED_IMAGE_MIME_TYPES,
  cancelBodyQuietly,
  createByteLimitedStream,
  fetchWithSafeRedirects,
  getConfiguredTikTokProviderHost,
  isAllowedMediaHost,
  resolvePlatformMediaStream,
} from "@/lib/providers";
import { checkRateLimit, getClientIp } from "@/lib/rate-limit";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 60;

const VALID_FORMATS = new Set<DownloadFormat>(["mp4", "mp3", "jpg"]);
const VALID_QUALITIES = new Set<VideoQuality>(["360p", "540p", "720p", "1080p"]);
const DEFAULT_MAX_DOWNLOAD_MB = 200;
const CONNECT_TIMEOUT_MS = 20_000;
const MIN_REAL_MEDIA_BYTES = 128;
const MOCK_CHUNK_SIZE = 32_768;
const MOCK_CHUNK_DELAY_MS = 25;

function isAcceptableUpstreamMime(
  format: DownloadFormat,
  rawContentType: string
): boolean {
  const mime = rawContentType.split(";")[0]?.trim().toLowerCase() ?? "";
  if (!mime) {
    return true;
  }

  if (
    mime.startsWith("text/") ||
    mime === "application/json" ||
    mime === "application/xml" ||
    mime === "image/svg+xml"
  ) {
    return false;
  }

  if (mime === "application/octet-stream" || mime === "binary/octet-stream") {
    return true;
  }

  if (format === "mp4") {
    return mime.startsWith("video/");
  }
  if (format === "mp3") {
    return mime.startsWith("audio/") || mime.startsWith("video/");
  }
  return ALLOWED_IMAGE_MIME_TYPES.has(mime);
}

function getMaxDownloadBytes(): number {
  const configured = Number(process.env.MAX_DOWNLOAD_MB);
  const mb =
    Number.isFinite(configured) && configured > 0
      ? configured
      : DEFAULT_MAX_DOWNLOAD_MB;
  return mb * 1024 * 1024;
}

function jsonError(
  code: AppErrorCode,
  message: string,
  status: number,
  extraHeaders?: Record<string, string>
): Response {
  return new Response(JSON.stringify({ code, message }), {
    status,
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Cache-Control": "no-store",
      ...extraHeaders,
    },
  });
}

function statusFromErrorCode(code: AppErrorCode): number {
  switch (code) {
    case "INVALID_URL":
    case "EMPTY_URL":
    case "UNRECOGNIZED_PATH":
    case "INVALID_PARAMS":
      return 400;
    case "PRIVATE_VIDEO":
    case "REGION_RESTRICTED":
      return 403;
    case "VIDEO_NOT_FOUND":
    case "VIDEO_UNAVAILABLE":
    case "EXPIRED_SHORT_LINK":
      return 404;
    case "RATE_LIMITED":
      return 429;
    case "NETWORK_ERROR":
      return 504;
    default:
      return 502;
  }
}

function buildDownloadHeaders(
  fileName: string,
  contentType: string,
  contentLength: number | null
): Headers {
  const headers = new Headers();
  const asciiFallback = fileName.replace(/[^\x20-\x7E]/g, "_").replace(/"/g, "_");
  headers.set(
    "Content-Disposition",
    `attachment; filename="${asciiFallback}"; filename*=UTF-8''${encodeURIComponent(fileName)}`
  );
  headers.set("Content-Type", contentType);
  if (contentLength !== null && Number.isFinite(contentLength) && contentLength > 0) {
    const lengthStr = String(Math.floor(contentLength));
    headers.set("Content-Length", lengthStr);
    headers.set("X-Content-Length", lengthStr);
  }
  headers.set("Cache-Control", "no-store");
  headers.set("X-Content-Type-Options", "nosniff");
  return headers;
}

function createMockMediaStream(
  totalBytes: number,
  format: DownloadFormat,
  signal: AbortSignal
): ReadableStream<Uint8Array> {
  let sent = 0;
  let timer: ReturnType<typeof setTimeout> | null = null;

  const cleanup = () => {
    if (timer) {
      clearTimeout(timer);
      timer = null;
    }
  };

  return new ReadableStream<Uint8Array>({
    pull(controller) {
      if (signal.aborted) {
        cleanup();
        controller.error(new DOMException("Unduhan dibatalkan.", "AbortError"));
        return;
      }

      if (sent >= totalBytes) {
        cleanup();
        controller.close();
        return;
      }

      const size = Math.min(MOCK_CHUNK_SIZE, totalBytes - sent);
      const chunk = new Uint8Array(size);
      // Isi byte deterministik agar integritas ukuran & stream mudah diverifikasi.
      if (sent === 0 && size >= 12) {
        if (format === "jpg") {
          // Header JPEG minimal placeholder (khusus mode mock lokal).
          chunk.set([0xff, 0xd8, 0xff, 0xe0, 0x00, 0x10, 0x4a, 0x46, 0x49, 0x46, 0x00, 0x01]);
        } else {
          // Header minimal placeholder MP4/audio (khusus mode mock lokal).
          chunk.set([0x00, 0x00, 0x00, 0x18, 0x66, 0x74, 0x79, 0x70, 0x6d, 0x70, 0x34, 0x32]);
        }
      } else {
        chunk.fill(sent % 251);
      }

      sent += size;
      return new Promise<void>((resolve) => {
        timer = setTimeout(() => {
          timer = null;
          if (signal.aborted) {
            controller.error(new DOMException("Unduhan dibatalkan.", "AbortError"));
            resolve();
            return;
          }
          controller.enqueue(chunk);
          if (sent >= totalBytes) {
            controller.close();
          }
          resolve();
        }, MOCK_CHUNK_DELAY_MS);
      });
    },
    cancel() {
      cleanup();
    },
  });
}

export async function GET(request: Request): Promise<Response> {
  const clientIp = getClientIp(request.headers);
  const rate = checkRateLimit(clientIp);
  if (!rate.allowed) {
    return jsonError("RATE_LIMITED", ERROR_MESSAGES.RATE_LIMITED, 429, {
      "Retry-After": String(rate.retryAfterSeconds),
    });
  }

  const { searchParams } = new URL(request.url);
  const rawUrl = searchParams.get("url") ?? "";
  const rawPlatform = (searchParams.get("platform") ?? "tiktok").toLowerCase();
  const preferredPlatform: DownloadPlatform =
    rawPlatform === "instagram"
      ? "instagram"
      : rawPlatform === "x"
        ? "x"
        : "tiktok";
  const rawFormat = (searchParams.get("format") ?? "mp4").toLowerCase();
  const rawQuality = searchParams.get("quality");
  const rawDup = searchParams.get("dup");
  const rawItem = searchParams.get("item");

  const detected = detectPlatformInput(rawUrl, preferredPlatform);
  if (!detected.ok) {
    return jsonError(
      "INVALID_PARAMS",
      `Parameter tidak valid: ${detected.message}`,
      400
    );
  }

  if (!VALID_FORMATS.has(rawFormat as DownloadFormat)) {
    return jsonError(
      "INVALID_PARAMS",
      "Parameter format tidak valid. Pilih mp4, mp3, atau jpg.",
      400
    );
  }
  const format = rawFormat as DownloadFormat;

  let quality: VideoQuality | null = null;
  const shouldParseQuality =
    format === "mp4" &&
    (detected.platform === "tiktok" ||
      (detected.platform === "x" && !rawItem && Boolean(rawQuality)));
  if (shouldParseQuality) {
    const candidate = (rawQuality ?? "720p") as VideoQuality;
    if (!VALID_QUALITIES.has(candidate)) {
      return jsonError(
        "INVALID_PARAMS",
        "Parameter kualitas tidak valid. Pilih 360p, 540p, 720p, atau 1080p.",
        400
      );
    }
    quality = candidate;
  }

  let slideIndex: number | null = null;
  if (rawItem !== null && rawItem.trim() !== "") {
    const parsedItem = Number(rawItem);
    if (Number.isInteger(parsedItem) && parsedItem >= 1 && parsedItem <= 50) {
      slideIndex = parsedItem;
    } else {
      return jsonError(
        "INVALID_PARAMS",
        "Parameter item tidak valid.",
        400
      );
    }
  }

  let duplicateIndex: number | undefined;
  if (rawDup !== null && rawDup.trim() !== "") {
    const parsedDup = Number(rawDup);
    if (Number.isInteger(parsedDup) && parsedDup >= 2 && parsedDup <= 999) {
      duplicateIndex = parsedDup;
    }
  }

  const resolved = await resolvePlatformMediaStream(
    detected.normalizedUrl,
    format,
    quality,
    slideIndex,
    detected.platform
  );

  if (!resolved.ok) {
    return jsonError(resolved.code, resolved.message, statusFromErrorCode(resolved.code));
  }

  const fileName = buildFileName(
    resolved.videoCode,
    quality,
    resolved.format,
    duplicateIndex,
    resolved.platform,
    slideIndex
  );

  if (resolved.isMock) {
    const stream = createMockMediaStream(
      resolved.mockBytes,
      resolved.format,
      request.signal
    );
    const headers = buildDownloadHeaders(
      fileName,
      resolved.contentType,
      resolved.mockBytes
    );
    return new Response(stream, { status: 200, headers });
  }

  const providerHost = getConfiguredTikTokProviderHost();
  if (!isAllowedMediaHost(resolved.mediaUrl, providerHost)) {
    return jsonError(
      "PROVIDER_ERROR",
      ERROR_MESSAGES.PROVIDER_ERROR,
      502
    );
  }

  const connectController = new AbortController();
  const onClientAbort = () => connectController.abort();
  if (request.signal.aborted) {
    return new Response(null, { status: 499 });
  }
  request.signal.addEventListener("abort", onClientAbort, { once: true });
  const connectTimer = setTimeout(() => {
    connectController.abort();
  }, CONNECT_TIMEOUT_MS);

  const fetched = await fetchWithSafeRedirects(resolved.mediaUrl, {
    validateUrl: (candidate) => isAllowedMediaHost(candidate, providerHost),
    maxHops: 3,
    signal: connectController.signal,
    headers: {
      "User-Agent":
        "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36",
      Referer: resolved.referer,
    },
  });

  clearTimeout(connectTimer);
  request.signal.removeEventListener("abort", onClientAbort);

  if (!fetched.ok) {
    if (fetched.reason === "aborted" && request.signal.aborted) {
      return new Response(null, { status: 499 });
    }
    if (fetched.reason === "disallowed_url") {
      return jsonError("PROVIDER_ERROR", ERROR_MESSAGES.PROVIDER_ERROR, 502);
    }
    return jsonError(
      "NETWORK_ERROR",
      "Koneksi ke sumber terputus, coba lagi.",
      502
    );
  }

  const upstream = fetched.response;
  if (upstream.status === 403) {
    await cancelBodyQuietly(upstream);
    return jsonError("PRIVATE_VIDEO", ERROR_MESSAGES.PRIVATE_VIDEO, 403);
  }
  if (upstream.status === 404) {
    await cancelBodyQuietly(upstream);
    return jsonError("VIDEO_NOT_FOUND", ERROR_MESSAGES.VIDEO_NOT_FOUND, 404);
  }
  if (!upstream.ok || !upstream.body) {
    await cancelBodyQuietly(upstream);
    return jsonError(
      "NETWORK_ERROR",
      "Koneksi ke sumber terputus, coba lagi.",
      502
    );
  }

  const upstreamContentType = upstream.headers.get("content-type") ?? "";
  if (!isAcceptableUpstreamMime(resolved.format, upstreamContentType)) {
    await cancelBodyQuietly(upstream);
    return jsonError(
      "PROVIDER_ERROR",
      "Sumber tidak mengirimkan berkas media yang valid. Coba lagi sebentar.",
      502
    );
  }

  const rawLength = upstream.headers.get("content-length");
  const parsedLength = rawLength ? Number(rawLength) : null;
  const contentLength =
    parsedLength !== null && Number.isFinite(parsedLength) && parsedLength > 0
      ? parsedLength
      : null;

  if (contentLength !== null && contentLength < MIN_REAL_MEDIA_BYTES) {
    await cancelBodyQuietly(upstream);
    return jsonError(
      "PROVIDER_ERROR",
      "Berkas dari sumber tidak valid atau sedang dibatasi. Coba lagi sebentar.",
      502
    );
  }

  if (contentLength !== null && contentLength > getMaxDownloadBytes()) {
    await cancelBodyQuietly(upstream);
    return jsonError(
      "PROVIDER_ERROR",
      "Ukuran file melebihi batas maksimal unduhan.",
      502
    );
  }

  const headers = buildDownloadHeaders(
    fileName,
    resolved.contentType,
    contentLength
  );

  return new Response(
    createByteLimitedStream(upstream.body, getMaxDownloadBytes()),
    {
      status: 200,
      headers,
    }
  );
}
