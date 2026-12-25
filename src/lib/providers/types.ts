import type { DownloadFormat, DownloadPlatform } from "@/lib/db";
import type { AppErrorCode } from "@/lib/errors";
import type { VideoInfo } from "@/types/video";

export interface ResolvedStreamEntry {
  url: string;
  contentType: string;
  format: DownloadFormat;
  mockBytes?: number;
  referer: string;
}

export type ProviderResolveResult =
  | {
      ok: true;
      info: VideoInfo;
      streamMap: Map<string, ResolvedStreamEntry>;
      isMock: boolean;
    }
  | {
      ok: false;
      code: AppErrorCode;
      message: string;
    };

export type ResolvedDownloadStream =
  | {
      ok: true;
      isMock: boolean;
      platform: DownloadPlatform;
      mediaUrl: string;
      mockBytes: number;
      videoCode: string;
      contentType: string;
      format: DownloadFormat;
      referer: string;
    }
  | {
      ok: false;
      code: AppErrorCode;
      message: string;
    };
