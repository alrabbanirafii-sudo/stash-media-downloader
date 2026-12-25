import { beforeEach, describe, expect, it } from "vitest";
import {
  checkRateLimit,
  getClientIp,
  resetRateLimitStore,
} from "../rate-limit";

describe("rate-limit", () => {
  beforeEach(() => {
    resetRateLimitStore();
  });

  it("mengizinkan 20 permintaan per menit dan menolak permintaan ke-21", () => {
    const start = 1_700_000_000_000;
    for (let i = 1; i <= 20; i += 1) {
      const res = checkRateLimit("203.0.113.10", { now: start });
      expect(res.allowed).toBe(true);
      expect(res.remaining).toBe(20 - i);
    }

    const blocked = checkRateLimit("203.0.113.10", { now: start + 5_000 });
    expect(blocked.allowed).toBe(false);
    expect(blocked.remaining).toBe(0);
    expect(blocked.retryAfterSeconds).toBeGreaterThan(0);

    // IP berbeda tetap diizinkan
    const otherIp = checkRateLimit("203.0.113.11", { now: start + 5_000 });
    expect(otherIp.allowed).toBe(true);
  });

  it("mereset penghitung setelah jendela waktu berakhir", () => {
    const start = 1_700_000_000_000;
    for (let i = 0; i < 20; i += 1) {
      checkRateLimit("198.51.100.5", { now: start });
    }
    expect(checkRateLimit("198.51.100.5", { now: start + 30_000 }).allowed).toBe(
      false
    );
    expect(checkRateLimit("198.51.100.5", { now: start + 60_001 }).allowed).toBe(
      true
    );
  });

  it("mengekstrak IP klien dengan prioritas x-vercel-forwarded-for, x-real-ip, x-forwarded-for, lalu unknown", () => {
    expect(
      getClientIp(
        new Headers({
          "x-vercel-forwarded-for": "198.51.100.20, 10.0.0.1",
          "x-real-ip": "198.51.100.7",
          "x-forwarded-for": "203.0.113.1, 10.0.0.2",
        })
      )
    ).toBe("198.51.100.20");
    expect(
      getClientIp(
        new Headers({
          "x-real-ip": "198.51.100.7",
          "x-forwarded-for": "203.0.113.1, 10.0.0.2",
        })
      )
    ).toBe("198.51.100.7");
    expect(
      getClientIp(new Headers({ "x-forwarded-for": "203.0.113.1, 10.0.0.2" }))
    ).toBe("203.0.113.1");
    expect(getClientIp(new Headers())).toBe("unknown");
  });

  it("memisahkan hitungan rate limit berdasarkan namespace", () => {
    const start = 1_700_000_000_000;
    const downloadLimit = checkRateLimit("203.0.113.99", {
      limit: 1,
      now: start,
    });
    expect(downloadLimit.allowed).toBe(true);
    expect(
      checkRateLimit("203.0.113.99", { limit: 1, now: start }).allowed
    ).toBe(false);

    const mediaLimit = checkRateLimit("203.0.113.99", {
      limit: 2,
      now: start,
      namespace: "media",
    });
    expect(mediaLimit.allowed).toBe(true);
    expect(mediaLimit.remaining).toBe(1);
  });
});
