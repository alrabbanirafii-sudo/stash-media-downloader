"use server";

import { ERROR_MESSAGES } from "@/lib/errors";
import { getPublicVideoInfo } from "@/lib/provider";
import { parseTikTokUrl } from "@/lib/tiktok";
import type { GetVideoInfoResult } from "@/types/video";

export async function getVideoInfo(url: string): Promise<GetVideoInfoResult> {
  // T-06: titik masuk pembatasan laju per IP

  try {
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
