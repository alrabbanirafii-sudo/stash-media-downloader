import { describe, expect, it } from "vitest";
import {
  isAllowedInstagramHost,
  parseInstagramInput,
  shortcodeToMediaId,
} from "../instagram";
import { detectPlatformInput } from "../platforms";

describe("parseInstagramInput", () => {
  it("menerima post, reel, dan share Instagram yang valid", () => {
    const post = parseInstagramInput(
      "https://www.instagram.com/p/CmUv48DLvxd/?igsh=abc"
    );
    expect(post.ok).toBe(true);
    if (post.ok) {
      expect(post.kind).toBe("post");
      expect(post.code).toBe("CmUv48DLvxd");
      expect(post.normalizedUrl).toBe("https://www.instagram.com/p/CmUv48DLvxd/");
    }

    const reel = parseInstagramInput(
      "https://www.instagram.com/leomessi/reel/Cxyz12345/"
    );
    expect(reel.ok).toBe(true);
    if (reel.ok) {
      expect(reel.kind).toBe("reel");
      expect(reel.code).toBe("Cxyz12345");
    }

    const share = parseInstagramInput("https://www.instagram.com/share/reel/ABC123/");
    expect(share.ok).toBe(true);
    if (share.ok) {
      expect(share.kind).toBe("share");
      expect(share.isShortLink).toBe(true);
    }
  });

  it("menolak story, highlight, profil, @username, path reserved, subdomain palsu, dan skema berbahaya", () => {
    const storySpecific = parseInstagramInput(
      "https://www.instagram.com/stories/nasa/3456789012345678901/"
    );
    expect(storySpecific.ok).toBe(false);
    if (!storySpecific.ok) {
      expect(storySpecific.code).toBe("UNRECOGNIZED_PATH");
      expect(storySpecific.message).toContain("Story");
    }

    expect(
      parseInstagramInput("https://www.instagram.com/stories/nasa/").ok
    ).toBe(false);
    expect(
      parseInstagramInput("https://www.instagram.com/stories/highlights/12345/").ok
    ).toBe(false);
    expect(parseInstagramInput("https://www.instagram.com/nasa/").ok).toBe(false);
    expect(parseInstagramInput("@nasa").ok).toBe(false);
    expect(parseInstagramInput("https://www.instagram.com/explore/").ok).toBe(false);
    expect(parseInstagramInput("https://www.instagram.com/direct/").ok).toBe(false);
    expect(parseInstagramInput("https://instagram.com.evil.com/p/abc/").ok).toBe(
      false
    );
    expect(isAllowedInstagramHost("instagram.com.evil.com")).toBe(false);
    expect(parseInstagramInput("javascript:alert(1)").ok).toBe(false);
    expect(parseInstagramInput("   ").ok).toBe(false);
  });

  it("mengekstrak link Instagram dari teks caption", () => {
    const withText = parseInstagramInput(
      "Cek foto ini ya https://www.instagram.com/p/CmUv48DLvxd/, keren!"
    );
    expect(withText.ok).toBe(true);
    if (withText.ok) {
      expect(withText.code).toBe("CmUv48DLvxd");
    }
  });

  it("mengonversi shortcode Instagram menjadi media id numerik", () => {
    expect(shortcodeToMediaId("CmUv48DLvxd")).toBe("2996230273062861917");
    expect(shortcodeToMediaId("invalid!")).toBeNull();
  });
});

describe("detectPlatformInput", () => {
  it("mendeteksi URL TikTok dan Instagram publik secara universal", () => {
    const tt = detectPlatformInput("https://vt.tiktok.com/ZSabc123/");
    expect(tt.ok).toBe(true);
    if (tt.ok) {
      expect(tt.platform).toBe("tiktok");
    }

    const ig = detectPlatformInput("https://www.instagram.com/p/CmUv48DLvxd/");
    expect(ig.ok).toBe(true);
    if (ig.ok) {
      expect(ig.platform).toBe("instagram");
    }
  });

  it("menolak platform belum didukung, @username, dan IG Story dengan pesan jelas", () => {
    const empty = detectPlatformInput("   ");
    expect(empty.ok).toBe(false);
    if (!empty.ok) {
      expect(empty.code).toBe("EMPTY_URL");
    }

    const handle = detectPlatformInput("@nasa");
    expect(handle.ok).toBe(false);
    if (!handle.ok) {
      expect(handle.code).toBe("INVALID_URL");
    }

    const yt = detectPlatformInput("https://www.youtube.com/watch?v=dQw4w9WgXcQ");
    expect(yt.ok).toBe(false);
    if (!yt.ok) {
      expect(yt.code).toBe("INVALID_URL");
      expect(yt.message).toContain("TikTok, Instagram, atau X");
    }

    const fbUrl = detectPlatformInput("https://www.facebook.com/watch/?v=123456");
    expect(fbUrl.ok).toBe(false);

    const igStory = detectPlatformInput(
      "https://www.instagram.com/stories/nasa/123456/"
    );
    expect(igStory.ok).toBe(false);
    if (!igStory.ok) {
      expect(igStory.code).toBe("UNRECOGNIZED_PATH");
      expect(igStory.message).toContain("Story");
    }
  });
});
