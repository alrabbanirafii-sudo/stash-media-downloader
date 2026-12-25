"use server";

import { headers } from "next/headers";
import { ERROR_MESSAGES } from "@/lib/errors";
import { getPublicVideoInfo } from "@/lib/provider";
import { checkRateLimit, getClientIp } from "@/lib/rate-limit";
import { parseTikTokUrl } from "@/lib/tiktok";
import type { GetVideoInfoResult } from "@/types/video";

export async function getVideoInfo(url: string): Promise<GetVideoInfoResult> {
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

    const parsed = parseTikTokUrl(url);
    if (!parsed.ok) {
      return {
        ok: false,
        code: parsed.code,
        message: parsed.message,
      };
    }

    return await getPublicVideoInfo(
      parsed.normalizedUrl,
      parsed.videoCode,
      parsed.isShortLink
    );
  } catch {
    return {
      ok: false,
      code: "UNKNOWN",
      message: ERROR_MESSAGES.UNKNOWN,
    };
  }
}
