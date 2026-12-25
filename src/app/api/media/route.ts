import {
  ALLOWED_IMAGE_MIME_TYPES,
  cancelBodyQuietly,
  createByteLimitedStream,
  fetchWithSafeRedirects,
  getMediaReferer,
  isAllowedImageProxyHost,
} from "@/lib/providers";
import { checkRateLimit, getClientIp } from "@/lib/rate-limit";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 30;

const MAX_IMAGE_BYTES = 15 * 1024 * 1024;
const IMAGE_TIMEOUT_MS = 10_000;
const MEDIA_RATE_LIMIT_PER_MINUTE = 60;

function jsonResponse(
  message: string,
  status: number,
  extraHeaders?: Record<string, string>
): Response {
  return new Response(JSON.stringify({ message }), {
    status,
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Cache-Control": "no-store",
      "X-Content-Type-Options": "nosniff",
      ...extraHeaders,
    },
  });
}

function isHotlinkRequest(request: Request): boolean {
  const fetchSite = request.headers.get("sec-fetch-site")?.toLowerCase();
  if (fetchSite === "cross-site") {
    return true;
  }

  const referer = request.headers.get("referer");
  if (!referer) {
    return false;
  }

  try {
    const requestOrigin = new URL(request.url).origin;
    const refererOrigin = new URL(referer).origin;
    return refererOrigin !== requestOrigin;
  } catch {
    return true;
  }
}

export async function GET(request: Request): Promise<Response> {
  const clientIp = getClientIp(request.headers);
  const rate = checkRateLimit(clientIp, {
    limit: MEDIA_RATE_LIMIT_PER_MINUTE,
    namespace: "media",
  });
  if (!rate.allowed) {
    return jsonResponse("Terlalu banyak permintaan gambar. Coba lagi sebentar.", 429, {
      "Retry-After": String(rate.retryAfterSeconds),
    });
  }

  if (isHotlinkRequest(request)) {
    return jsonResponse("Akses gambar dari situs luar tidak diizinkan.", 403);
  }

  const { searchParams } = new URL(request.url);
  const rawUrl = searchParams.get("url")?.trim() ?? "";

  if (!rawUrl || !isAllowedImageProxyHost(rawUrl)) {
    return jsonResponse("URL gambar tidak diizinkan.", 403);
  }

  const fetched = await fetchWithSafeRedirects(rawUrl, {
    validateUrl: isAllowedImageProxyHost,
    maxHops: 3,
    signal: AbortSignal.timeout(IMAGE_TIMEOUT_MS),
    headers: {
      "User-Agent":
        "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36",
      Referer: getMediaReferer(rawUrl),
      Accept: "image/avif,image/webp,image/apng,image/png,image/jpeg,image/gif,*/*;q=0.5",
    },
  });

  if (!fetched.ok) {
    if (fetched.reason === "disallowed_url") {
      return jsonResponse("URL gambar tujuan tidak diizinkan.", 403);
    }
    return jsonResponse("Gagal memuat gambar dari sumber.", 502);
  }

  const upstream = fetched.response;
  if (!upstream.ok || !upstream.body) {
    await cancelBodyQuietly(upstream);
    return jsonResponse(
      "Gambar tidak tersedia dari sumber.",
      upstream.status === 404 ? 404 : 502
    );
  }

  const rawContentType = upstream.headers.get("content-type") ?? "";
  const mime = rawContentType.split(";")[0]?.trim().toLowerCase() ?? "";
  if (!ALLOWED_IMAGE_MIME_TYPES.has(mime)) {
    await cancelBodyQuietly(upstream);
    return jsonResponse("Respons sumber bukan berkas gambar yang didukung.", 415);
  }

  const rawLength = upstream.headers.get("content-length");
  const parsedLength = rawLength ? Number(rawLength) : null;
  if (
    parsedLength !== null &&
    Number.isFinite(parsedLength) &&
    parsedLength > MAX_IMAGE_BYTES
  ) {
    await cancelBodyQuietly(upstream);
    return jsonResponse("Ukuran gambar melebihi batas.", 502);
  }

  const headers = new Headers();
  headers.set("Content-Type", mime);
  if (parsedLength !== null && Number.isFinite(parsedLength) && parsedLength > 0) {
    headers.set("Content-Length", String(Math.floor(parsedLength)));
  }
  headers.set("Cache-Control", "private, max-age=600");
  headers.set("X-Content-Type-Options", "nosniff");
  headers.set("Content-Security-Policy", "default-src 'none'; sandbox");

  return new Response(createByteLimitedStream(upstream.body, MAX_IMAGE_BYTES), {
    status: 200,
    headers,
  });
}
