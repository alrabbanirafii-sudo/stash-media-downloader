import type { DownloadFormat, VideoQuality } from "@/lib/db";
import type { AppErrorCode } from "@/lib/errors";

export interface VideoOption {
  id: string;
  format: DownloadFormat;
  quality: VideoQuality | null;
  label: string;
  available: boolean;
  unavailableReason: string | null;
  estimatedSizeBytes: number | null;
}

export interface VideoInfo {
  videoCode: string;
  normalizedUrl: string;
  title: string;
  creatorName: string;
  thumbnail: string;
  durationSeconds: number;
  options: VideoOption[];
}

export type GetVideoInfoResult =
  | {
      ok: true;
      data: VideoInfo;
    }
  | {
      ok: false;
      code: AppErrorCode;
      message: string;
      retryAfterSeconds?: number;
    };
