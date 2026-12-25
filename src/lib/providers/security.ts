const ALLOWED_TIKTOK_MEDIA_SUFFIXES = [
  "tikwm.com",
  "tiktokcdn.com",
  "tiktokcdn-us.com",
  "tiktokcdn-eu.com",
  "tiktokv.com",
  "byteoversea.com",
  "ibytedtos.com",
  "ibyteimg.com",
  "muscdn.com",
];

const ALLOWED_INSTAGRAM_MEDIA_SUFFIXES = [
  "cdninstagram.com",
  "fbcdn.net",
  "instagram.com",
];

const ALL_ALLOWED_MEDIA_SUFFIXES = [
  ...ALLOWED_TIKTOK_MEDIA_SUFFIXES,
  ...ALLOWED_INSTAGRAM_MEDIA_SUFFIXES,
];

export function isPrivateOrLocalHost(hostname: string): boolean {
  const h = hostname.trim().toLowerCase().replace(/^\[|\]$/g, "");
  if (
    h === "localhost" ||
    h === "127.0.0.1" ||
    h === "::1" ||
    h === "0.0.0.0" ||
    h.endsWith(".local") ||
    h.endsWith(".internal")
  ) {
    return true;
  }
  if (/^10\./.test(h) || /^192\.168\./.test(h) || /^169\.254\./.test(h)) {
    return true;
  }
  if (/^172\.(1[6-9]|2\d|3[0-1])\./.test(h)) {
    return true;
  }
  return false;
}

export function isAllowedMediaHost(
  urlString: string,
  configuredProviderHost?: string | null
): boolean {
  let parsed: URL;
  try {
    parsed = new URL(urlString);
  } catch {
    return false;
  }

  if (parsed.protocol !== "https:") {
    return false;
  }

  const host = parsed.hostname.toLowerCase().replace(/\.$/, "");
  if (!host || isPrivateOrLocalHost(host)) {
    return false;
  }

  if (
    configuredProviderHost &&
    (host === configuredProviderHost || host.endsWith(`.${configuredProviderHost}`))
  ) {
    return true;
  }

  return ALL_ALLOWED_MEDIA_SUFFIXES.some(
    (suffix) => host === suffix || host.endsWith(`.${suffix}`)
  );
}

export function isInstagramMediaUrl(urlString: string): boolean {
  try {
    const host = new URL(urlString).hostname.toLowerCase().replace(/\.$/, "");
    return ALLOWED_INSTAGRAM_MEDIA_SUFFIXES.some(
      (suffix) => host === suffix || host.endsWith(`.${suffix}`)
    );
  } catch {
    return false;
  }
}

export function needsImageProxy(urlString: string): boolean {
  try {
    const host = new URL(urlString).hostname.toLowerCase().replace(/\.$/, "");
    return (
      host === "cdninstagram.com" ||
      host.endsWith(".cdninstagram.com") ||
      host === "fbcdn.net" ||
      host.endsWith(".fbcdn.net")
    );
  } catch {
    return false;
  }
}

export function toDisplayThumbnailUrl(urlString: string): string {
  if (!urlString) return "";
  if (urlString.startsWith("data:") || urlString.startsWith("/api/media?")) {
    return urlString;
  }
  if (needsImageProxy(urlString)) {
    return `/api/media?url=${encodeURIComponent(urlString)}`;
  }
  return urlString;
}

export function getMediaReferer(urlString: string): string {
  return isInstagramMediaUrl(urlString)
    ? "https://www.instagram.com/"
    : "https://www.tiktok.com/";
}
