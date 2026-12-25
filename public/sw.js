const OFFLINE_HTML = `<!doctype html>
<html lang="id">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <title>Stash - Sedang Offline</title>
    <style>
      body {
        margin: 0;
        min-height: 100vh;
        display: flex;
        align-items: center;
        justify-content: center;
        padding: 24px;
        font-family: system-ui, -apple-system, sans-serif;
        background: #F7F6F2;
        color: #18181B;
      }
      @media (prefers-color-scheme: dark) {
        body {
          background: #121210;
          color: #F4F3EE;
        }
        main {
          background: #1B1B18;
          border-color: #31302B;
        }
        p {
          color: #B2B0A6;
        }
      }
      main {
        max-width: 400px;
        width: 100%;
        background: #FFFFFF;
        border: 1px solid #D6D3CB;
        border-radius: 14px;
        padding: 24px;
        text-align: center;
      }
      h1 {
        margin: 0 0 8px;
        font-size: 18px;
      }
      p {
        margin: 0 0 16px;
        font-size: 14px;
        line-height: 1.5;
        color: #52525B;
      }
      .retry-btn {
        display: inline-flex;
        align-items: center;
        justify-content: center;
        min-height: 44px;
        padding: 0 20px;
        border-radius: 10px;
        background: #0F6E6E;
        color: #FFFFFF;
        font-size: 14px;
        font-weight: 600;
        text-decoration: none;
      }
    </style>
  </head>
  <body>
    <main>
      <h1>Tidak ada koneksi internet</h1>
      <p>Periksa jaringan HP kamu, lalu coba muat ulang halaman ini.</p>
      <a class="retry-btn" href="">Coba lagi</a>
    </main>
  </body>
</html>`;

self.addEventListener("install", () => {
  self.skipWaiting();
});

self.addEventListener("activate", (event) => {
  event.waitUntil(self.clients.claim());
});

self.addEventListener("fetch", (event) => {
  const req = event.request;
  if (req.method !== "GET") {
    return;
  }

  let url;
  try {
    url = new URL(req.url);
  } catch {
    return;
  }

  if (url.pathname.startsWith("/api/")) {
    return;
  }

  if (req.mode === "navigate") {
    event.respondWith(
      fetch(req).catch(
        () =>
          new Response(OFFLINE_HTML, {
            status: 503,
            headers: { "Content-Type": "text/html; charset=utf-8" },
          })
      )
    );
  }
});
