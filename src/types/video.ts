import type {
  DownloadFormat,
  DownloadPlatform,
  MediaKind,
  VideoQuality,
} from "@/lib/db";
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

export interface MediaSlide {
  index: number;
  type: "video" | "photo";
  thumbnail: string;
  format: "mp4" | "jpg";
  label: string;
  durationSeconds?: number;
  estimatedSizeBytes: number | null;
  previewVideoUrl?: string;
}

export interface VideoInfo {
  platform: DownloadPlatform;
  kind: MediaKind;
  videoCode: string;
  normalizedUrl: string;
  title: string;
  creatorName: string;
  thumbnail: string;
  durationSeconds: number;
  options: VideoOption[];
  slides: MediaSlide[];
  notice?: string;
  previewVideoUrl?: string;
}

export type MediaInfo = VideoInfo;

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
