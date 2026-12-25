"use server";

import { headers } from "next/headers";
import type { DownloadPlatform } from "@/lib/db";
import { ERROR_MESSAGES } from "@/lib/errors";
import { detectPlatformInput } from "@/lib/platforms";
import { getPublicMediaInfo } from "@/lib/providers";
import { checkRateLimit, getClientIp } from "@/lib/rate-limit";
import type { GetVideoInfoResult } from "@/types/video";

export async function getVideoInfo(
  url: string,
  preferredPlatform: DownloadPlatform = "tiktok"
): Promise<GetVideoInfoResult> {
  try {
    const requestHeaders = await headers();
    const clientIp = getClientIp(requestHeaders);
    const rate = checkRateLimit(clientIp);
    if (!rate.allowed) {
      return {
        ok: false,
        code: "RATE_LIMITED",
        message: ERROR_MESSAGES.RATE_LIMITED,
        retryAfterSeconds: rate.retryAfterSeconds,
      };
    }

    const detected = detectPlatformInput(url, preferredPlatform);
    if (!detected.ok) {
      return {
        ok: false,
        code: detected.code,
        message: detected.message,
      };
    }

    return await getPublicMediaInfo(detected.normalizedUrl, detected.platform);
  } catch {
    return {
      ok: false,
      code: "UNKNOWN",
      message: ERROR_MESSAGES.UNKNOWN,
    };
  }
}
