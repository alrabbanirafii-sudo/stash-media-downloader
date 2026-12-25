import { getMediaReferer, isAllowedMediaHost } from "@/lib/providers";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 30;

const MAX_IMAGE_BYTES = 15 * 1024 * 1024;
const IMAGE_TIMEOUT_MS = 10_000;

export async function GET(request: Request): Promise<Response> {
  const { searchParams } = new URL(request.url);
  const rawUrl = searchParams.get("url")?.trim() ?? "";

  if (!rawUrl || !isAllowedMediaHost(rawUrl)) {
    return new Response(
      JSON.stringify({ message: "URL gambar tidak diizinkan." }),
      {
        status: 403,
        headers: {
          "Content-Type": "application/json; charset=utf-8",
          "Cache-Control": "no-store",
        },
      }
    );
  }

  let upstream: Response;
  try {
    upstream = await fetch(rawUrl, {
      method: "GET",
      signal: AbortSignal.timeout(IMAGE_TIMEOUT_MS),
      cache: "no-store",
      headers: {
        "User-Agent":
          "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36",
        Referer: getMediaReferer(rawUrl),
        Accept: "image/avif,image/webp,image/apng,image/*,*/*;q=0.8",
      },
    });
  } catch {
    return new Response(
      JSON.stringify({ message: "Gagal memuat gambar dari sumber." }),
      {
        status: 502,
        headers: {
          "Content-Type": "application/json; charset=utf-8",
          "Cache-Control": "no-store",
        },
      }
    );
  }

  if (!upstream.ok || !upstream.body) {
    return new Response(
      JSON.stringify({ message: "Gambar tidak tersedia dari sumber." }),
      {
        status: upstream.status === 404 ? 404 : 502,
        headers: {
          "Content-Type": "application/json; charset=utf-8",
          "Cache-Control": "no-store",
        },
      }
    );
  }

  const contentType = upstream.headers.get("content-type")?.toLowerCase() ?? "";
  if (!contentType.startsWith("image/")) {
    try {
      await upstream.body.cancel();
    } catch {
      // Abaikan galat saat menutup stream non-gambar.
    }
    return new Response(
      JSON.stringify({ message: "Respons sumber bukan berkas gambar." }),
      {
        status: 415,
        headers: {
          "Content-Type": "application/json; charset=utf-8",
          "Cache-Control": "no-store",
        },
      }
    );
  }

  const rawLength = upstream.headers.get("content-length");
  const parsedLength = rawLength ? Number(rawLength) : null;
  if (
    parsedLength !== null &&
    Number.isFinite(parsedLength) &&
    parsedLength > MAX_IMAGE_BYTES
  ) {
    try {
      await upstream.body.cancel();
    } catch {
      // Abaikan galat saat menutup stream terlalu besar.
    }
    return new Response(
      JSON.stringify({ message: "Ukuran gambar melebihi batas." }),
      {
        status: 502,
        headers: {
          "Content-Type": "application/json; charset=utf-8",
          "Cache-Control": "no-store",
        },
      }
    );
  }

  const headers = new Headers();
  headers.set("Content-Type", contentType);
  if (parsedLength !== null && Number.isFinite(parsedLength) && parsedLength > 0) {
    headers.set("Content-Length", String(Math.floor(parsedLength)));
  }
  headers.set("Cache-Control", "private, max-age=600");
  headers.set("X-Content-Type-Options", "nosniff");

  return new Response(upstream.body, {
    status: 200,
    headers,
  });
}
