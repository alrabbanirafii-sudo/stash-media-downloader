import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "TikTok Downloader Tanpa Watermark",
    short_name: "TikTok DL",
    description:
      "Unduh video TikTok tanpa watermark format MP4 atau MP3 tanpa login dan tanpa iklan.",
    start_url: "/",
    display: "standalone",
    background_color: "#F7F6F2",
    theme_color: "#0F6E6E",
    lang: "id",
    icons: [
      {
        src: "/icons/icon-192.png",
        sizes: "192x192",
        type: "image/png",
      },
      {
        src: "/icons/icon-512.png",
        sizes: "512x512",
        type: "image/png",
      },
    ],
  };
}
