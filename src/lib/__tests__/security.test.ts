import { describe, expect, it } from "vitest";
import {
  createByteLimitedStream,
  getMediaReferer,
  isAllowedImageProxyHost,
  isAllowedMediaHost,
  isPrivateOrLocalHost,
  isXMediaUrl,
  toDisplayThumbnailUrl,
} from "../providers/security";

describe("providers/security", () => {
  describe("isPrivateOrLocalHost", () => {
    it("menolak IP lokal, loopback, privat, CGNAT, dan IPv6 lokal", () => {
      const blocked = [
        "localhost",
        "sub.localhost",
        "127.0.0.1",
        "127.0.0.2",
        "127.255.255.254",
        "0.0.0.0",
        "0.1.2.3",
        "10.0.0.1",
        "172.16.0.1",
        "172.31.255.255",
        "192.168.1.1",
        "169.254.169.254",
        "100.64.0.1",
        "100.127.255.255",
        "::1",
        "[::1]",
        "::",
        "::ffff:127.0.0.1",
        "fc00::1",
        "fd12:3456::1",
        "fe80::1",
        "service.internal",
        "printer.local",
        "",
      ];

      for (const host of blocked) {
        expect(isPrivateOrLocalHost(host), host).toBe(true);
      }
    });

    it("mengizinkan hostname publik normal", () => {
      expect(isPrivateOrLocalHost("scontent.cdninstagram.com")).toBe(false);
      expect(isPrivateOrLocalHost("p16-sign-sg.tiktokcdn.com")).toBe(false);
      expect(isPrivateOrLocalHost("172.32.0.1")).toBe(false);
      expect(isPrivateOrLocalHost("100.63.0.1")).toBe(false);
    });
  });

  describe("isAllowedMediaHost & isAllowedImageProxyHost", () => {
    it("mengizinkan CDN media TikTok dan Instagram HTTPS port 443", () => {
      expect(isAllowedMediaHost("https://scontent.cdninstagram.com/v/t51/a.jpg")).toBe(
        true
      );
      expect(isAllowedMediaHost("https://video.xx.fbcdn.net/v/a.mp4")).toBe(true);
      expect(isAllowedMediaHost("https://www.tikwm.com/video/media/play/123.mp4")).toBe(
        true
      );
      expect(
        isAllowedMediaHost("https://p16-sign.tiktokcdn-us.com:443/obj/img.jpg")
      ).toBe(true);
    });

    it("menolak http, port tidak standar, user:pass, dan host tiruan", () => {
      expect(isAllowedMediaHost("http://scontent.cdninstagram.com/a.jpg")).toBe(false);
      expect(isAllowedMediaHost("https://scontent.cdninstagram.com:8443/a.jpg")).toBe(
        false
      );
      expect(
        isAllowedMediaHost("https://user:pass@scontent.cdninstagram.com/a.jpg")
      ).toBe(false);
      expect(isAllowedMediaHost("https://cdninstagram.com.evil.example/a.jpg")).toBe(
        false
      );
      expect(isAllowedMediaHost("https://cdninstagram.com@evil.example/a.jpg")).toBe(
        false
      );
      expect(isAllowedMediaHost("https://www.instagram.com/p/abc/")).toBe(false);
      expect(isAllowedMediaHost("https://l.instagram.com/?u=https://evil.com")).toBe(
        false
      );
    });

    it("membatasi /api/media hanya untuk CDN gambar (bukan instagram.com atau tikwm.com)", () => {
      expect(
        isAllowedImageProxyHost("https://scontent.cdninstagram.com/v/t51/photo.jpg")
      ).toBe(true);
      expect(
        isAllowedImageProxyHost("https://instagram.fsub8-2.fna.fbcdn.net/v/photo.jpg")
      ).toBe(true);
      expect(
        isAllowedImageProxyHost("https://p16-sign-sg.tiktokcdn.com/obj/cover.jpg")
      ).toBe(true);
      expect(isAllowedImageProxyHost("https://www.instagram.com/")).toBe(false);
      expect(isAllowedImageProxyHost("https://l.instagram.com/")).toBe(false);
      expect(isAllowedImageProxyHost("https://www.tikwm.com/img.jpg")).toBe(false);
    });

    it("mendukung configuredProviderHost untuk media kustom non-privat", () => {
      expect(
        isAllowedMediaHost("https://cdn.my-provider.example/v.mp4", "my-provider.example")
      ).toBe(true);
      expect(
        isAllowedMediaHost("https://127.0.0.1/v.mp4", "127.0.0.1")
      ).toBe(false);
    });

    it("mengizinkan CDN resmi X dan mengatur referer X", () => {
      const videoUrl =
        "https://video.twimg.com/ext_tw_video/1732820284301058052/pu/vid/avc1/1280x720/a.mp4";
      const thumbUrl =
        "https://pbs.twimg.com/ext_tw_video_thumb/1732820284301058052/pu/img/a.jpg";

      expect(isAllowedMediaHost(videoUrl)).toBe(true);
      expect(isAllowedMediaHost(thumbUrl)).toBe(true);
      expect(isAllowedImageProxyHost(thumbUrl)).toBe(true);
      expect(isAllowedImageProxyHost(videoUrl)).toBe(false);
      expect(isXMediaUrl(videoUrl)).toBe(true);
      expect(isXMediaUrl(thumbUrl)).toBe(true);
      expect(getMediaReferer(videoUrl)).toBe("https://x.com/");
      expect(getMediaReferer(thumbUrl)).toBe("https://x.com/");
    });
  });

  describe("toDisplayThumbnailUrl", () => {
    it("membungkus CDN Instagram lewat /api/media dan menolak skema berbahaya", () => {
      const igUrl = "https://scontent.cdninstagram.com/v/photo.jpg";
      expect(toDisplayThumbnailUrl(igUrl)).toBe(
        `/api/media?url=${encodeURIComponent(igUrl)}`
      );
      expect(toDisplayThumbnailUrl("javascript:alert(1)")).toBe("");
      expect(toDisplayThumbnailUrl("https://evil.example/a.jpg")).toBe("");
      expect(toDisplayThumbnailUrl("data:image/svg+xml;charset=UTF-8,%3Csvg%3E")).toBe(
        "data:image/svg+xml;charset=UTF-8,%3Csvg%3E"
      );
    });
  });

  describe("createByteLimitedStream", () => {
    it("mengizinkan stream di bawah batas dan memutus stream yang melebihi batas", async () => {
      const makeStream = (chunks: number[]) =>
        new ReadableStream<Uint8Array>({
          start(controller) {
            for (const size of chunks) {
              controller.enqueue(new Uint8Array(size));
            }
            controller.close();
          },
        });

      const okReader = createByteLimitedStream(makeStream([4, 6]), 10).getReader();
      let total = 0;
      while (true) {
        const { done, value } = await okReader.read();
        if (done) break;
        total += value.byteLength;
      }
      expect(total).toBe(10);

      const failReader = createByteLimitedStream(makeStream([6, 6]), 10).getReader();
      await expect(async () => {
        while (true) {
          const { done } = await failReader.read();
          if (done) break;
        }
      }).rejects.toThrow("MAX_BYTES_EXCEEDED");
    });
  });
});
