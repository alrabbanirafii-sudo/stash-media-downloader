import { describe, expect, it } from "vitest";
import { isAllowedTikTokHost, parseTikTokUrl } from "../tiktok";

describe("parseTikTokUrl", () => {
  it("menerima keempat format link TikTok yang valid", () => {
    const full = parseTikTokUrl(
      "https://www.tiktok.com/@dapurbunda/video/7312345678901234567?_r=1&is_from_webapp=1"
    );
    expect(full.ok).toBe(true);
    if (full.ok) {
      expect(full.videoCode).toBe("7312345678901234567");
      expect(full.isShortLink).toBe(false);
      expect(full.normalizedUrl).toBe(
        "https://www.tiktok.com/@dapurbunda/video/7312345678901234567"
      );
    }

    const vt = parseTikTokUrl("https://vt.tiktok.com/ZSabc123/");
    expect(vt.ok).toBe(true);
    if (vt.ok) {
      expect(vt.videoCode).toBe("ZSabc123");
      expect(vt.isShortLink).toBe(true);
      expect(vt.normalizedUrl).toBe("https://vt.tiktok.com/ZSabc123/");
    }

    const vm = parseTikTokUrl("https://vm.tiktok.com/ZSxyz999/?t=1");
    expect(vm.ok).toBe(true);
    if (vm.ok) {
      expect(vm.videoCode).toBe("ZSxyz999");
      expect(vm.isShortLink).toBe(true);
    }

    const tShort = parseTikTokUrl("https://www.tiktok.com/t/ZT123abc/");
    expect(tShort.ok).toBe(true);
    if (tShort.ok) {
      expect(tShort.videoCode).toBe("ZT123abc");
      expect(tShort.isShortLink).toBe(true);
    }
  });

  it("menolak input kosong dengan pesan Indonesia", () => {
    const empty = parseTikTokUrl("   ");
    expect(empty.ok).toBe(false);
    if (!empty.ok) {
      expect(empty.code).toBe("EMPTY_URL");
      expect(empty.message).toContain("Tempel link TikTok dulu");
    }
  });

  it("menolak domain non-TikTok, subdomain palsu, dan skema berbahaya", () => {
    const ig = parseTikTokUrl("https://www.instagram.com/reel/xyz");
    expect(ig.ok).toBe(false);
    if (!ig.ok) {
      expect(ig.code).toBe("INVALID_URL");
      expect(ig.message).toContain("bukan link TikTok");
    }

    const evil = parseTikTokUrl("https://tiktok.com.evil.com/@akun/video/123");
    expect(evil.ok).toBe(false);
    expect(isAllowedTikTokHost("tiktok.com.evil.com")).toBe(false);

    const jsScheme = parseTikTokUrl("javascript:alert(1)");
    expect(jsScheme.ok).toBe(false);
  });

  it("menolak path TikTok yang tidak dikenali", () => {
    const profile = parseTikTokUrl("https://www.tiktok.com/@dapurbunda");
    expect(profile.ok).toBe(false);
    if (!profile.ok) {
      expect(profile.code).toBe("UNRECOGNIZED_PATH");
    }
  });

  it("otomatis mengekstrak link TikTok dari teks yang bercampur caption", () => {
    const withCaption = parseTikTokUrl(
      "Keren banget resepnya! https://vt.tiktok.com/ZSabc123/ wajib coba."
    );
    expect(withCaption.ok).toBe(true);
    if (withCaption.ok) {
      expect(withCaption.videoCode).toBe("ZSabc123");
      expect(withCaption.normalizedUrl).toBe("https://vt.tiktok.com/ZSabc123/");
    }

    const withOtherUrl = parseTikTokUrl(
      "Lihat ini https://www.instagram.com/reel/xyz"
    );
    expect(withOtherUrl.ok).toBe(false);
    if (!withOtherUrl.ok) {
      expect(withOtherUrl.code).toBe("INVALID_URL");
    }
  });

  it("menerima link TikTok photo slideshow dan story publik", () => {
    const photo = parseTikTokUrl(
      "https://www.tiktok.com/@dapurbunda/photo/7399999999999999999"
    );
    expect(photo.ok).toBe(true);
    if (photo.ok) {
      expect(photo.videoCode).toBe("7399999999999999999");
      expect(photo.contentType).toBe("photo");
    }

    const story = parseTikTokUrl(
      "https://www.tiktok.com/@dapurbunda/story/7388888888888888888"
    );
    expect(story.ok).toBe(true);
    if (story.ok) {
      expect(story.videoCode).toBe("7388888888888888888");
      expect(story.contentType).toBe("story");
    }
  });
});
