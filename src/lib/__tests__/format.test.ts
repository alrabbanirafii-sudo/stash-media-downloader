import { describe, expect, it } from "vitest";
import {
  buildFileName,
  formatBytes,
  formatDateId,
  formatDuration,
  formatFileSize,
  formatRelativeDate,
} from "../format";

describe("format utils", () => {
  it("memformat ukuran file dengan koma desimal Indonesia (basis 1024)", () => {
    expect(formatFileSize(8_808_038)).toBe("8,4 MB");
    expect(formatBytes(8_808_038)).toBe("8,4 MB");
    expect(formatFileSize(512)).toBe("512 B");
    expect(formatFileSize(1_536)).toBe("1,5 KB");
    expect(formatFileSize(2 * 1024 * 1024 * 1024)).toBe("2,0 GB");
    expect(formatFileSize(0)).toBe("0 B");
    expect(formatFileSize(-100)).toBe("0 B");
  });

  it("memformat durasi ke mm:ss atau hh:mm:ss", () => {
    expect(formatDuration(45)).toBe("00:45");
    expect(formatDuration(125)).toBe("02:05");
    expect(formatDuration(3_661)).toBe("01:01:01");
    expect(formatDuration(-5)).toBe("00:00");
  });

  it("memformat tanggal absolut zona Asia/Jakarta", () => {
    expect(formatDateId("2026-12-26T08:15:00+07:00")).toBe(
      "26 Des 2026, 08.15 WIB"
    );
  });

  it("memformat tanggal relatif Hari ini, Kemarin, dan tanggal lengkap", () => {
    const now = new Date("2026-12-26T15:00:00+07:00");
    expect(formatRelativeDate("2026-12-26T08:15:00+07:00", now)).toBe(
      "Hari ini, 08.15 WIB"
    );
    expect(formatRelativeDate("2026-12-25T20:00:00+07:00", now)).toBe("Kemarin");
    expect(formatRelativeDate("2026-12-20T19:30:00+07:00", now)).toBe(
      "20 Des 2026, 19.30 WIB"
    );
  });

  it("membangun nama file aman beserta penanganan duplikat", () => {
    expect(buildFileName("ZSabc123", "720p", "mp4")).toBe(
      "tiktok_ZSabc123_720p.mp4"
    );
    expect(buildFileName("ZSabc123", null, "mp3")).toBe(
      "tiktok_ZSabc123_audio.mp3"
    );
    expect(buildFileName("ZSabc123", "720p", "mp4", 2)).toBe(
      "tiktok_ZSabc123_720p (2).mp4"
    );
    expect(buildFileName("bad/code:1", "720p", "mp4")).toBe(
      "tiktok_bad_code_1_720p.mp4"
    );
    expect(buildFileName("ZSfoto123", null, "jpg", undefined, "tiktok", 2)).toBe(
      "tiktok_ZSfoto123_slide2.jpg"
    );
    expect(buildFileName("CmUv48DLvxd", null, "jpg", undefined, "instagram")).toBe(
      "instagram_CmUv48DLvxd.jpg"
    );
    expect(buildFileName("CmUv48DLvxd", null, "mp4", 2, "instagram", 3)).toBe(
      "instagram_CmUv48DLvxd_slide3 (2).mp4"
    );
    expect(
      buildFileName("1732824684683784516", "1080p", "mp4", undefined, "x")
    ).toBe("x_1732824684683784516_1080p.mp4");
    expect(
      buildFileName("1732824684683784516", null, "mp4", 2, "x", 2)
    ).toBe("x_1732824684683784516_slide2 (2).mp4");
  });
});
