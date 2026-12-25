const ALLOWED_TIKTOK_IMAGE_SUFFIXES = [
  "tiktokcdn.com",
  "tiktokcdn-us.com",
  "tiktokcdn-eu.com",
  "ibytedtos.com",
  "ibyteimg.com",
  "muscdn.com",
];

const ALLOWED_TIKTOK_MEDIA_SUFFIXES = [
  "tikwm.com",
  "tiktokv.com",
  "byteoversea.com",
  ...ALLOWED_TIKTOK_IMAGE_SUFFIXES,
];

const ALLOWED_INSTAGRAM_MEDIA_SUFFIXES = ["cdninstagram.com", "fbcdn.net"];

const ALLOWED_X_IMAGE_SUFFIXES = ["pbs.twimg.com"];
const ALLOWED_X_MEDIA_SUFFIXES = ["video.twimg.com", "pbs.twimg.com"];

const ALL_ALLOWED_MEDIA_SUFFIXES = [
  ...ALLOWED_TIKTOK_MEDIA_SUFFIXES,
  ...ALLOWED_INSTAGRAM_MEDIA_SUFFIXES,
  ...ALLOWED_X_MEDIA_SUFFIXES,
];

const ALLOWED_IMAGE_PROXY_SUFFIXES = [
  ...ALLOWED_INSTAGRAM_MEDIA_SUFFIXES,
  ...ALLOWED_TIKTOK_IMAGE_SUFFIXES,
  ...ALLOWED_X_IMAGE_SUFFIXES,
];

export const ALLOWED_IMAGE_MIME_TYPES = new Set([
  "image/jpeg",
  "image/jpg",
  "image/png",
  "image/webp",
  "image/avif",
  "image/gif",
]);

function normalizeHostname(hostname: string): string {
  return hostname.trim().toLowerCase().replace(/^\[|\]$/g, "").replace(/\.$/, "");
}

function matchesSuffix(host: string, suffix: string): boolean {
  return host === suffix || host.endsWith(`.${suffix}`);
}

export function isPrivateOrLocalHost(hostname: string): boolean {
  const h = normalizeHostname(hostname);
  if (
    !h ||
    h === "localhost" ||
    h === "::1" ||
    h === "::" ||
    h === "0.0.0.0" ||
    h.endsWith(".localhost") ||
    h.endsWith(".local") ||
    h.endsWith(".internal")
  ) {
    return true;
  }

  // Rentang IPv4 privat, loopback, link-local, dan CGNAT.
  if (
    /^127\./.test(h) ||
    /^0\./.test(h) ||
    /^10\./.test(h) ||
    /^192\.168\./.test(h) ||
    /^169\.254\./.test(h) ||
    /^172\.(1[6-9]|2\d|3[0-1])\./.test(h) ||
    /^100\.(6[4-9]|[7-9]\d|1[0-1]\d|12[0-7])\./.test(h)
  ) {
    return true;
  }

  // Rentang IPv6 loopback, ULA, link-local, dan IPv4-mapped.
  if (
    /^::ffff:/.test(h) ||
    /^f[cd][0-9a-f]{2}:/.test(h) ||
    /^fe[89ab][0-9a-f]:/.test(h) ||
    /^0:0:0:0:0:0:0:[01]$/.test(h)
  ) {
    return true;
  }

  return false;
}

export function parseSafeHttpsUrl(urlString: string): URL | null {
  let parsed: URL;
  try {
    parsed = new URL(urlString);
  } catch {
    return null;
  }

  if (parsed.protocol !== "https:") {
    return null;
  }

  if (parsed.username || parsed.password) {
    return null;
  }

  // WHATWG URL menormalkan port :443 menjadi string kosong "".
  if (parsed.port !== "") {
    return null;
  }

  const host = normalizeHostname(parsed.hostname);
  if (!host || isPrivateOrLocalHost(host)) {
    return null;
  }

  return parsed;
}

export function isAllowedMediaHost(
  urlString: string,
  configuredProviderHost?: string | null
): boolean {
  const parsed = parseSafeHttpsUrl(urlString);
  if (!parsed) {
    return false;
  }

  const host = normalizeHostname(parsed.hostname);
  if (configuredProviderHost) {
    const providerHost = normalizeHostname(configuredProviderHost);
    if (providerHost && !isPrivateOrLocalHost(providerHost) && matchesSuffix(host, providerHost)) {
      return true;
    }
  }

  return ALL_ALLOWED_MEDIA_SUFFIXES.some((suffix) => matchesSuffix(host, suffix));
}

export function isAllowedImageProxyHost(urlString: string): boolean {
  const parsed = parseSafeHttpsUrl(urlString);
  if (!parsed) {
    return false;
  }

  const host = normalizeHostname(parsed.hostname);
  return ALLOWED_IMAGE_PROXY_SUFFIXES.some((suffix) => matchesSuffix(host, suffix));
}

export function isInstagramMediaUrl(urlString: string): boolean {
  try {
    const host = normalizeHostname(new URL(urlString).hostname);
    return ALLOWED_INSTAGRAM_MEDIA_SUFFIXES.some((suffix) =>
      matchesSuffix(host, suffix)
    );
  } catch {
    return false;
  }
}

export function isXMediaUrl(urlString: string): boolean {
  try {
    const host = normalizeHostname(new URL(urlString).hostname);
    return ALLOWED_X_MEDIA_SUFFIXES.some((suffix) => matchesSuffix(host, suffix));
  } catch {
    return false;
  }
}

export function needsImageProxy(urlString: string): boolean {
  return isInstagramMediaUrl(urlString);
}

export function toDisplayThumbnailUrl(
  urlString: string,
  configuredProviderHost?: string | null
): string {
  if (!urlString) return "";
  if (
    urlString.startsWith("data:image/svg+xml") ||
    urlString.startsWith("/api/media?")
  ) {
    return urlString;
  }
  if (!isAllowedMediaHost(urlString, configuredProviderHost)) {
    return "";
  }
  if (needsImageProxy(urlString)) {
    return `/api/media?url=${encodeURIComponent(urlString)}`;
  }
  return urlString;
}

export function getMediaReferer(urlString: string): string {
  if (isXMediaUrl(urlString)) {
    return "https://x.com/";
  }
  return isInstagramMediaUrl(urlString)
    ? "https://www.instagram.com/"
    : "https://www.tiktok.com/";
}

export async function cancelBodyQuietly(response: Response): Promise<void> {
  if (!response.body) return;
  try {
    await response.body.cancel();
  } catch {
    // Abaikan galat saat menutup stream yang tidak dipakai.
  }
}

export interface SafeRedirectFetchOptions {
  validateUrl: (urlString: string) => boolean;
  maxHops?: number;
  signal?: AbortSignal;
  headers?: HeadersInit;
}

export type SafeRedirectFetchResult =
  | { ok: true; response: Response; finalUrl: string }
  | {
      ok: false;
      reason: "disallowed_url" | "too_many_redirects" | "network_error" | "aborted";
    };

export async function fetchWithSafeRedirects(
  initialUrl: string,
  options: SafeRedirectFetchOptions
): Promise<SafeRedirectFetchResult> {
  const maxHops = options.maxHops ?? 3;
  let currentUrl = initialUrl;

  for (let hop = 0; hop <= maxHops; hop += 1) {
    if (!options.validateUrl(currentUrl)) {
      return { ok: false, reason: "disallowed_url" };
    }

    let response: Response;
    try {
      response = await fetch(currentUrl, {
        method: "GET",
        redirect: "manual",
        cache: "no-store",
        signal: options.signal,
        headers: options.headers,
      });
    } catch (error) {
      if (
        options.signal?.aborted ||
        (error instanceof DOMException && error.name === "AbortError") ||
        (error instanceof Error && error.name === "AbortError")
      ) {
        return { ok: false, reason: "aborted" };
      }
      return { ok: false, reason: "network_error" };
    }

    if (response.status >= 300 && response.status < 400) {
      const location = response.headers.get("location");
      await cancelBodyQuietly(response);

      if (!location || hop >= maxHops) {
        return { ok: false, reason: "too_many_redirects" };
      }

      let nextUrl: string;
      try {
        nextUrl = new URL(location, currentUrl).toString();
      } catch {
        return { ok: false, reason: "disallowed_url" };
      }

      if (!options.validateUrl(nextUrl)) {
        return { ok: false, reason: "disallowed_url" };
      }

      currentUrl = nextUrl;
      continue;
    }

    return { ok: true, response, finalUrl: currentUrl };
  }

  return { ok: false, reason: "too_many_redirects" };
}

export function createByteLimitedStream(
  source: ReadableStream<Uint8Array>,
  maxBytes: number
): ReadableStream<Uint8Array> {
  let received = 0;
  const limiter = new TransformStream<Uint8Array, Uint8Array>({
    transform(chunk, controller) {
      received += chunk.byteLength;
      if (received > maxBytes) {
        controller.error(new Error("MAX_BYTES_EXCEEDED"));
        return;
      }
      controller.enqueue(chunk);
    },
  });

  return source.pipeThrough(limiter);
}
