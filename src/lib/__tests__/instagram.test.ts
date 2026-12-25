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
  it("auto-deteksi URL lintas platform tanpa memicu switch dari @username di tab TikTok", () => {
    const igFromTikTokTab = detectPlatformInput(
      "https://www.instagram.com/p/CmUv48DLvxd/",
      "tiktok"
    );
    expect(igFromTikTokTab.ok).toBe(true);
    if (igFromTikTokTab.ok) {
      expect(igFromTikTokTab.platform).toBe("instagram");
    }

    const handleFromTikTokTab = detectPlatformInput("@nasa", "tiktok");
    expect(handleFromTikTokTab.ok).toBe(false);

    const handleFromIgTab = detectPlatformInput("@nasa", "instagram");
    expect(handleFromIgTab.ok).toBe(true);
    if (handleFromIgTab.ok) {
      expect(handleFromIgTab.platform).toBe("instagram");
    }
  });
});
