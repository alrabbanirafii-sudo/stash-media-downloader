import { describe, expect, it } from "vitest";
import { detectPlatformInput } from "../platforms";
import { isAllowedXHost, isAllowedXRedirectHost, parseXInput } from "../x";

describe("parseXInput", () => {
  it("menerima berbagai format link post X/Twitter yang valid", () => {
    const xStatus = parseXInput(
      "https://x.com/vercel/status/1732824684683784516?s=20"
    );
    expect(xStatus).toEqual({
      ok: true,
      kind: "status",
      isShortLink: false,
      tweetId: "1732824684683784516",
      normalizedUrl: "https://x.com/vercel/status/1732824684683784516",
    });

    const twitterMobile = parseXInput(
      "https://mobile.twitter.com/user_name/status/1732824684683784516/video/1"
    );
    expect(twitterMobile.ok).toBe(true);
    if (twitterMobile.ok) {
      expect(twitterMobile.normalizedUrl).toBe(
        "https://x.com/user_name/status/1732824684683784516"
      );
    }

    const webStatus = parseXInput(
      "https://x.com/i/web/status/1732824684683784516"
    );
    expect(webStatus.ok).toBe(true);
    if (webStatus.ok) {
      expect(webStatus.normalizedUrl).toBe(
        "https://x.com/i/status/1732824684683784516"
      );
    }

    const fxLink = parseXInput(
      "https://fxtwitter.com/vercel/status/1732824684683784516"
    );
    expect(fxLink.ok).toBe(true);

    const shortLink = parseXInput("https://t.co/AbCdEf1234");
    expect(shortLink).toEqual({
      ok: true,
      kind: "short",
      isShortLink: true,
      tweetId: "AbCdEf1234",
      normalizedUrl: "https://t.co/AbCdEf1234",
    });
  });

  it("mengekstrak link X dari teks bagikan", () => {
    const shared = parseXInput(
      "Cek video ini bro https://x.com/vercel/status/1732824684683784516."
    );
    expect(shared.ok).toBe(true);
    if (shared.ok) {
      expect(shared.tweetId).toBe("1732824684683784516");
    }
  });

  it("menolak profil X, Spaces, URL kosong, dan domain tidak dikenal", () => {
    expect(parseXInput("").ok).toBe(false);
    expect(parseXInput("https://x.com/vercel").ok).toBe(false);
    expect(parseXInput("https://x.com/i/spaces/1abc2def3").ok).toBe(false);
    expect(parseXInput("https://youtube.com/watch?v=dQw4w9WgXcQ").ok).toBe(false);
    expect(isAllowedXHost("x.com.evil.example")).toBe(false);
    expect(isAllowedXRedirectHost("fxtwitter.com")).toBe(false);
    expect(isAllowedXRedirectHost("x.com")).toBe(true);
  });

  it("terdeteksi otomatis oleh detectPlatformInput sebagai platform x", () => {
    const detected = detectPlatformInput(
      "https://twitter.com/vercel/status/1732824684683784516"
    );
    expect(detected.ok).toBe(true);
    if (detected.ok) {
      expect(detected.platform).toBe("x");
      expect(detected.videoCode).toBe("1732824684683784516");
    }

    const profileErr = detectPlatformInput("https://x.com/vercel");
    expect(profileErr.ok).toBe(false);
    if (!profileErr.ok) {
      expect(profileErr.code).toBe("UNRECOGNIZED_PATH");
    }
  });
});
