import { describe, expect, it } from "vitest";
import {
  isAllowedInstagramHost,
  parseInstagramInput,
  shortcodeToMediaId,
} from "../instagram";
import { detectPlatformInput } from "../platforms";

describe("parseInstagramInput", () => {
  it("menerima post, reel, share, story spesifik, link profil, dan @username", () => {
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

    const story = parseInstagramInput(
      "https://www.instagram.com/stories/instagram/3456789012345678901/"
    );
    expect(story.ok).toBe(true);
    if (story.ok) {
      expect(story.kind).toBe("story");
      expect(story.username).toBe("instagram");
      expect(story.storyId).toBe("3456789012345678901");
    }

    const storyAll = parseInstagramInput(
      "https://www.instagram.com/stories/nasa/"
    );
    expect(storyAll.ok).toBe(true);
    if (storyAll.ok) {
      expect(storyAll.kind).toBe("stories_all");
      expect(storyAll.username).toBe("nasa");
    }

    const handle = parseInstagramInput("@NASA");
    expect(handle.ok).toBe(true);
    if (handle.ok) {
      expect(handle.kind).toBe("stories_all");
      expect(handle.username).toBe("nasa");
      expect(handle.normalizedUrl).toBe("https://www.instagram.com/stories/nasa/");
    }
  });

  it("menolak path reserved, subdomain palsu, skema berbahaya, dan highlight", () => {
    expect(parseInstagramInput("https://www.instagram.com/explore/").ok).toBe(false);
    expect(parseInstagramInput("https://www.instagram.com/direct/").ok).toBe(false);
    expect(
      parseInstagramInput("https://www.instagram.com/stories/highlights/12345/").ok
    ).toBe(false);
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
  it("mendeteksi URL TikTok, Instagram, dan @username secara universal", () => {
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

    const handle = detectPlatformInput("@nasa");
    expect(handle.ok).toBe(true);
    if (handle.ok && handle.platform === "instagram") {
      expect(handle.platform).toBe("instagram");
      expect(handle.igKind).toBe("stories_all");
    } else {
      expect.fail("Expected Instagram stories_all detection");
    }
  });

  it("menolak platform belum didukung dan memberi pesan spesifik sesuai jenis input", () => {
    const empty = detectPlatformInput("   ");
    expect(empty.ok).toBe(false);
    if (!empty.ok) {
      expect(empty.code).toBe("EMPTY_URL");
    }

    const yt = detectPlatformInput("https://www.youtube.com/watch?v=dQw4w9WgXcQ");
    expect(yt.ok).toBe(false);
    if (!yt.ok) {
      expect(yt.code).toBe("INVALID_URL");
      expect(yt.message).toContain("TikTok dan Instagram");
    }

    const xUrl = detectPlatformInput("https://x.com/nasa/status/123456");
    expect(xUrl.ok).toBe(false);
    if (!xUrl.ok) {
      expect(xUrl.code).toBe("INVALID_URL");
    }

    const igHighlight = detectPlatformInput(
      "https://www.instagram.com/stories/highlights/123456/"
    );
    expect(igHighlight.ok).toBe(false);
    if (!igHighlight.ok) {
      expect(igHighlight.code).toBe("UNRECOGNIZED_PATH");
      expect(igHighlight.message).toContain("highlight");
    }

    const ttProfile = detectPlatformInput("https://www.tiktok.com/@dapurbunda");
    expect(ttProfile.ok).toBe(false);
    if (!ttProfile.ok) {
      expect(ttProfile.code).toBe("UNRECOGNIZED_PATH");
      expect(ttProfile.message).toContain("TikTok");
    }
  });
});
