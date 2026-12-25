# Task Benchmark: TikTok Downloader Tanpa Watermark

- Stack: Next.js App Router + Tailwind CSS v4 + Server Actions + IndexedDB (riwayat unduhan lokal di perangkat)
- Total Task: 12
- Selesai: 12

## Fase 1: Fondasi Proyek & Skema Data

### [x] T-01: Inisialisasi Next.js App Router dan Tailwind CSS v4

- **Kompleksitas:** LOW
- **Rekomendasi Model:** Fast / Flash Tier (Gemini Flash / Flash Lite, Claude Haiku, GPT-4.1 mini)
- **Alasan Pemilihan Model:** Scaffolding standar dengan pola yang sudah baku dan risiko desain rendah.

Buat proyek Next.js App Router dengan TypeScript di folder src/app. Pasang Tailwind CSS v4 dengan konfigurasi lewat CSS (@import "tailwindcss" dan @theme di globals.css), tanpa tailwind.config.js. Atur layout.tsx dengan lang="id", viewport mobile-first mulai 360 px, dan halaman utama page.tsx sebagai placeholder satu layar.

**Acceptance Criteria:**
- npm run dev berjalan tanpa error dan halaman utama tampil
- Tidak ada file tailwind.config.js dan kelas Tailwind v4 berfungsi dari globals.css
- Atribut html lang bernilai id

**Prompt Siap Paste:**
```text
[Agent Target: Antigravity | Task T-01 | Fase 1: Inisialisasi Next.js App Router dan Tailwind CSS v4]

**Role & Konteks**
Kamu adalah engineer frontend senior. Proyek: "TikTok Downloader Tanpa Watermark", yaitu aplikasi fullstack tanpa database dengan Next.js App Router, TypeScript, Tailwind CSS v4, Server Actions, dan IndexedDB untuk riwayat lokal. Task ini hanya menyiapkan fondasi proyek. Prinsip produk: satu layar, satu tugas, tanpa login, tanpa iklan. Pengguna utama memakai Chrome Android, jadi desain mobile-first mulai lebar 360 px.

**Tugas Spesifik**
1. Inisialisasi proyek Next.js (versi terbaru) dengan TypeScript, App Router, dan struktur `src/app`. Gunakan ESLint. Jangan buat file `tailwind.config.js` atau `tailwind.config.ts`.
2. Pasang Tailwind CSS v4 lewat `tailwindcss` dan `@tailwindcss/postcss`. Buat `postcss.config.mjs` dengan plugin `@tailwindcss/postcss`.
3. Di `src/app/globals.css`, gunakan `@import "tailwindcss";` dan blok `@theme { ... }` berisi token dasar: warna utama, warna latar, warna galat, dan font sans.
4. Di `src/app/layout.tsx`:
   - Set `<html lang="id">`.
   - Ekspor `metadata` (title "TikTok Downloader Tanpa Watermark", description berbahasa Indonesia).
   - Ekspor `viewport` (`width: "device-width"`, `initialScale: 1`).
   - Impor `globals.css`.
5. Di `src/app/page.tsx`, buat placeholder satu layar: container `max-w-md mx-auto px-4`, judul, dan teks bantuan "Salin link video dari TikTok, lalu tempel di sini". Pakai beberapa kelas Tailwind v4 dan satu token dari `@theme` agar terbukti berfungsi. Tata letak harus rapi di 360 px tanpa scroll horizontal.
6. Pastikan skrip `dev`, `build`, `lint` di `package.json` berjalan.

**Kriteria Selesai**
- [ ] `npm run dev` berjalan tanpa error dan halaman utama tampil.
- [ ] Tidak ada `tailwind.config.js` atau `tailwind.config.ts`.
- [ ] Kelas Tailwind v4 dan token `@theme` dari `globals.css` bekerja.
- [ ] Atribut `html lang` bernilai `id`.
- [ ] Tampilan 360 px tanpa overflow horizontal.
- [ ] `npm run build` dan `npm run lint` lolos.

**Batasan Eksekusi**
- Kerjakan hanya cakupan T-01. Jangan membuat IndexedDB, Server Action, atau Route Handler.
- Jangan tambah library UI tambahan.
- Placeholder cukup statis, tetapi struktur harus siap diisi komponen berikutnya (siapkan ruang untuk loading, empty, dan error state di fase berikutnya).
- Verifikasi build dan lint sebelum menyatakan selesai.

Konteks File Referensi:
- Acuan Arsitektur & Alur: baca `FLOW.md` (User Flow, Peta Rute, dan ERD).
```

### [x] T-02: Lapisan IndexedDB untuk downloads dan preferences

- **Kompleksitas:** HIGH
- **Rekomendasi Model:** High / XHigh Reasoning Tier (Gemini Hydrogen XHigh / Pro High, Claude Opus / Sonnet Thinking, o3 / o4-mini)
- **Alasan Pemilihan Model:** Struktur data dan constraint penyimpanan lokal memengaruhi seluruh fitur riwayat dan preferensi.

Buat modul src/lib/db.ts yang membuka database IndexedDB dengan object store downloads (id UUID, sourceUrl, videoCode, title, creatorName, thumbnailUrl, format mp4/mp3, quality string atau null, fileSizeBytes, status selesai/gagal/dibatalkan, createdAt ISO 8601 offset +07:00) dan object store preferences (defaultFormat, defaultQuality). Sediakan fungsi addDownload, listDownloads (maksimal 20 terbaru), deleteDownload, clearDownloads, getPreferences, dan setPreferences. Semua kode hanya berjalan di sisi klien.

**Acceptance Criteria:**
- Kedua object store terbuat dengan field sesuai tabel PRD
- listDownloads mengembalikan paling banyak 20 item terurut dari yang terbaru
- Tidak ada kode IndexedDB yang dieksekusi di server

**Prompt Siap Paste:**
```text
[Agent Target: Antigravity | Task T-02 | Fase 2: Lapisan IndexedDB untuk downloads dan preferences]

**Role & Konteks**
Kamu adalah engineer frontend senior. Proyek: "TikTok Downloader Tanpa Watermark" (Next.js App Router, TypeScript, Tailwind v4, Server Actions). Riwayat unduhan disimpan hanya di perangkat pengguna lewat IndexedDB, tanpa server dan tanpa akun. Task ini membuat lapisan data klien. Asumsikan T-01 sudah selesai.

**Tugas Spesifik**
1. Buat `src/lib/db.ts`. Letakkan `"use client"` atau pastikan modul hanya dipakai dari komponen klien. Semua akses `indexedDB` harus dijaga dengan `typeof window !== "undefined"` dan `"indexedDB" in window`, supaya tidak pernah dieksekusi di server saat render atau build.
2. Buka database (mis. `tiktok-downloader`, versi 1) lewat fungsi internal `openDb()` dengan `onupgradeneeded` yang membuat:
   - Object store `downloads` dengan keyPath `id` (UUID dari `crypto.randomUUID()`), dan index `createdAt`. Field: `id`, `sourceUrl`, `videoCode`, `title`, `creatorName`, `thumbnailUrl`, `format` ("mp4" | "mp3"), `quality` (string atau `null`), `fileSizeBytes`, `status` ("selesai" | "gagal" | "dibatalkan"), `createdAt` (string ISO 8601 dengan offset `+07:00`).
   - Object store `preferences` dengan satu record (key tetap, mis. `"user"`): `defaultFormat`, `defaultQuality`.
3. Ekspor tipe TypeScript `DownloadRecord`, `Preferences`, `DownloadStatus`.
4. Ekspor fungsi async:
   - `addDownload(input)`: membuat `id` dan `createdAt` (+07:00), menyimpan, lalu mengembalikan record.
   - `listDownloads()`: maksimal 20 item, urut terbaru dulu (gunakan index `createdAt` dengan cursor `prev`).
   - `deleteDownload(id)`.
   - `clearDownloads()`.
   - `getPreferences()`: mengembalikan default `{ defaultFormat: "mp4", defaultQuality: "720p" }` bila belum ada.
   - `setPreferences(prefs)`.
5. Opsional ringan: setelah `addDownload`, pangkas data lama yang melebihi 20 item agar store tidak membengkak.
6. Tangani galat (IndexedDB tidak tersedia, mode privat, kuota penuh) dengan melempar `Error` berpesan bahasa Indonesia yang bisa ditampilkan UI.

**Kriteria Selesai**
- [ ] Kedua object store terbuat dengan field sesuai spesifikasi.
- [ ] `listDownloads` mengembalikan paling banyak 20 item, terbaru dulu.
- [ ] `deleteDownload`, `clearDownloads`, `getPreferences`, `setPreferences` bekerja.
- [ ] Tidak ada kode IndexedDB yang dieksekusi di server (build SSR tidak error).
- [ ] `createdAt` berformat ISO 8601 dengan `+07:00`.
- [ ] `npm run build` dan `npm run lint` lolos.

**Batasan Eksekusi**
- Kerjakan hanya `src/lib/db.ts` (dan tipe pendukungnya). Jangan membuat UI riwayat.
- Tanpa library tambahan; gunakan API IndexedDB native dengan pembungkus Promise.
- Tangani state error dengan jelas karena UI nanti membutuhkan pesan loading, empty, dan error.
- Verifikasi build dan lint.

Konteks File Referensi:
- Acuan Arsitektur & Alur: baca `FLOW.md` (User Flow, Peta Rute, dan ERD).
```

### [x] T-03: Utilitas validasi link TikTok dan format Indonesia

- **Kompleksitas:** MEDIUM
- **Rekomendasi Model:** Medium / Balanced Tier (Gemini Neon Medium / Pro, Claude Sonnet, GPT-4.1)
- **Alasan Pemilihan Model:** Logika regex dan pemformatan yang terdefinisi jelas tetapi punya banyak kasus tepi.

Buat src/lib/tiktok.ts berisi parseTikTokUrl yang menerima https://www.tiktok.com/@akun/video/ID, https://vt.tiktok.com/KODE/, https://vm.tiktok.com/KODE/, dan https://www.tiktok.com/t/KODE/, lalu mengembalikan videoCode atau galat berbahasa Indonesia. Buat src/lib/format.ts untuk ukuran dengan koma desimal (8,4 MB), durasi mm:ss, tanggal zona lokal (26 Des 2026, 08.15 WIB), dan penamaan file tiktok_{kodeVideo}_{kualitas}.{ekstensi}.

**Acceptance Criteria:**
- Keempat format link valid diterima dan link non-TikTok ditolak dengan pesan jelas
- Ukuran 8808038 byte tampil sebagai 8,4 MB
- Nama file untuk ZSabc123 kualitas 720p mp4 menjadi tiktok_ZSabc123_720p.mp4

**Prompt Siap Paste:**
```text
[Agent Target: Antigravity | Task T-03 | Fase 1: Utilitas validasi link TikTok dan format Indonesia]

**Role & Konteks**
Kamu adalah engineer TypeScript senior. Proyek: "TikTok Downloader Tanpa Watermark" (Next.js App Router, Tailwind v4, Server Actions). Modul ini murni (tanpa efek samping) dan akan dipakai di klien (validasi input, tampilan pratinjau dan riwayat) dan di server (`getVideoInfo`, `GET /api/download`). Semua pesan untuk pengguna berbahasa Indonesia.

**Tugas Spesifik**
1. Buat `src/lib/tiktok.ts` dengan fungsi `parseTikTokUrl(input: string)`:
   - Trim input, lalu parse dengan `URL`. Hanya terima protokol http/https.
   - Terima host `tiktok.com`, `www.tiktok.com`, `vt.tiktok.com`, `vm.tiktok.com`.
   - Pola valid: `https://www.tiktok.com/@akun/video/ID`, `https://vt.tiktok.com/KODE/`, `https://vm.tiktok.com/KODE/`, `https://www.tiktok.com/t/KODE/`.
   - Kembalikan hasil terdiskriminasi: `{ ok: true, videoCode, isShortLink, normalizedUrl }` atau `{ ok: false, message }`.
   - Pesan galat contoh: input kosong ("Tempel link TikTok dulu"), host lain seperti Instagram ("Ini bukan link TikTok. Salin link dari tombol Bagikan di TikTok."), host benar tetapi path tidak dikenali ("Format link TikTok tidak dikenali").
   - Hindari celah: host seperti `tiktok.com.evil.com` harus ditolak (cocokkan host persis, bukan `includes`).
2. Buat `src/lib/format.ts` dengan fungsi:
   - `formatFileSize(bytes)`: koma desimal, satu angka di belakang koma, basis 1024 (8808038 menjadi "8,4 MB"; juga tangani KB dan GB).
   - `formatDuration(seconds)`: format `mm:ss` (45 menjadi "00:45").
   - `formatDateId(iso)`: zona waktu Asia/Jakarta, contoh "26 Des 2026, 08.15 WIB" (singkatan bulan Indonesia, jam pakai titik). Pakai `Intl.DateTimeFormat` dengan `timeZone: "Asia/Jakarta"` atau perakitan manual yang konsisten.
   - `buildFileName(videoCode, quality, format)`: `tiktok_{kodeVideo}_{kualitas}.{ekstensi}`; untuk MP3 tanpa kualitas, gunakan pola tetap yang terdokumentasi (mis. `tiktok_{kodeVideo}_audio.mp3`).
3. Tambahkan tes unit kecil bila runner sudah ada, atau verifikasi manual lewat skrip sementara yang dihapus setelahnya.

**Kriteria Selesai**
- [ ] Keempat format link valid diterima, link non-TikTok ditolak dengan pesan jelas.
- [ ] `tiktok.com.evil.com` dan skema non-http ditolak.
- [ ] 8808038 byte tampil "8,4 MB".
- [ ] `buildFileName("ZSabc123", "720p", "mp4")` menghasilkan `tiktok_ZSabc123_720p.mp4`.
- [ ] 45 detik tampil "00:45".
- [ ] `npm run build` dan `npm run lint` lolos.

**Batasan Eksekusi**
- Kerjakan hanya dua file util ini. Jangan membuat UI, Server Action, atau Route Handler.
- Tanpa dependensi baru; fungsi harus aman dijalankan di server maupun klien.
- Tangani input kosong dan aneh tanpa melempar galat tak terduga.
- Verifikasi build dan lint.

Konteks File Referensi:
- Acuan Arsitektur & Alur: baca `FLOW.md` (User Flow, Peta Rute, dan ERD).
- Acuan UX & UI: baca `DESIGN.md` (inventaris layar, state matrix, dan delegasi/aturan visual agent).
```

## Fase 2: Logika Inti Server

### [x] T-04: Server Action getVideoInfo di actions.ts

- **Kompleksitas:** HIGH
- **Rekomendasi Model:** High / XHigh Reasoning Tier (Gemini Hydrogen XHigh / Pro High, Claude Opus / Sonnet Thinking, o3 / o4-mini)
- **Alasan Pemilihan Model:** Mengambil metadata dari sumber eksternal dengan banyak kasus galat memerlukan penalaran cermat.

Buat src/app/actions.ts dengan 'use server' dan Server Action getVideoInfo(url) yang memvalidasi link, menelusuri redirect link pendek vt.tiktok.com dan vm.tiktok.com, lalu mengambil metadata: thumbnail, judul, nama kreator, durasi, dan daftar kualitas tersedia (360p, 540p, 720p, 1080p) beserta perkiraan ukuran per opsi, termasuk opsi MP3. Kembalikan hasil terstruktur dengan kode galat untuk link tidak valid, video privat, video dihapus, dibatasi wilayah, dan jaringan terputus, semuanya dengan pesan bahasa Indonesia. Tidak ada penyimpanan di server.

**Acceptance Criteria:**
- Link vt.tiktok.com valid mengembalikan metadata lengkap dan daftar kualitas
- Video privat, dihapus, dan dibatasi wilayah menghasilkan pesan galat Indonesia yang berbeda
- Server Action tidak menulis link atau data ke penyimpanan apa pun

**Prompt Siap Paste:**
```text
[Agent Target: Antigravity | Task T-04 | Fase 1: Server Action getVideoInfo di actions.ts]

**Role & Konteks**
Kamu adalah engineer fullstack senior. Proyek: "TikTok Downloader Tanpa Watermark" (Next.js App Router, TypeScript, Server Actions). Aplikasi tanpa database. Server hanya menerima tautan TikTok, meminta metadata ke penyedia pihak ketiga, dan tidak menyimpan apa pun. Task ini memakai `parseTikTokUrl` dari `src/lib/tiktok.ts` (T-03). Pengambilan metadata adalah Server Action, sedangkan pengunduhan file adalah Route Handler terpisah (T-05).

**Tugas Spesifik**
1. Buat `src/app/actions.ts` dengan `"use server"` di baris pertama dan ekspor `getVideoInfo(url: string)`.
2. Alur fungsi:
   - Validasi dengan `parseTikTokUrl`. Bila gagal, kembalikan galat `INVALID_URL` dengan pesan dari parser.
   - Untuk link pendek `vt.tiktok.com` dan `vm.tiktok.com`, telusuri redirect di server (`fetch` dengan `redirect: "manual"` dan batas hop, mis. 5, timeout via `AbortSignal.timeout`). Setelah redirect, pastikan host tujuan tetap domain TikTok (cegah SSRF); tolak host lain.
   - Ambil metadata dari penyedia pihak ketiga lewat satu fungsi pembungkus internal (`fetchProviderMetadata`) yang URL dan kunci API-nya dibaca dari environment variable (dokumentasikan di `.env.example`; jangan hardcode rahasia).
   - Petakan hasil ke bentuk terstruktur: `thumbnail`, `title`, `creatorName`, `durationSeconds`, `videoCode`, dan `options[]` berisi item MP4 (360p, 540p, 720p, 1080p) dengan `available` (boolean) dan `estimatedSizeBytes`, ditambah satu opsi MP3.
3. Tipe hasil terdiskriminasi: `{ ok: true, data }` atau `{ ok: false, code, message }`. Kode galat: `INVALID_URL`, `PRIVATE_VIDEO`, `VIDEO_NOT_FOUND`, `REGION_RESTRICTED`, `NETWORK_ERROR`, `UNKNOWN`. Pesan Indonesia yang berbeda, contoh: "Video ini privat sehingga tidak bisa diunduh", "Video tidak ditemukan, mungkin sudah dihapus", "Video ini dibatasi di wilayahmu", "Koneksi terputus, coba lagi".
4. Jangan melempar galat mentah ke klien; tangkap semua dan kembalikan `ok: false`. Jangan log URL pengguna secara lengkap.
5. Opsi kualitas yang tidak tersedia ditandai `available: false` agar UI bisa menonaktifkannya ("Tidak tersedia untuk video ini").
6. (Pemanggilan rate limit dari T-06 dipasang nanti; sisakan titik masuk di awal fungsi tanpa mengimplementasikannya sekarang.)

**Kriteria Selesai**
- [ ] Link `vt.tiktok.com` valid mengembalikan metadata lengkap dan daftar kualitas.
- [ ] Video privat, dihapus, dan dibatasi wilayah menghasilkan pesan berbeda.
- [ ] Redirect ke host non-TikTok ditolak.
- [ ] Tidak ada penulisan link atau data ke file, cache, atau penyimpanan apa pun di server.
- [ ] Rahasia hanya dari env var; `.env.example` tersedia.
- [ ] `npm run build` dan `npm run lint` lolos.

**Batasan Eksekusi**
- Kerjakan hanya Server Action dan helper pendukungnya. Jangan membuat UI atau Route Handler download.
- Tangani state loading (timeout), empty (metadata kosong), dan error dengan hasil terstruktur.
- Verifikasi build dan lint; jika penyedia pihak ketiga belum dipilih, buat adapter yang mudah diganti dan mock yang jelas dilabeli.

Konteks File Referensi:
- Acuan Arsitektur & Alur: baca `FLOW.md` (User Flow, Peta Rute, dan ERD).
```

### [x] T-05: Route Handler GET /api/download dengan streaming

- **Kompleksitas:** HIGH
- **Rekomendasi Model:** High / XHigh Reasoning Tier (Gemini Hydrogen XHigh / Pro High, Claude Opus / Sonnet Thinking, o3 / o4-mini)
- **Alasan Pemilihan Model:** Streaming, header, dan pembatalan menuntut penanganan aliran data yang tepat dan integritas byte.

Buat src/app/api/download/route.ts sebagai Route Handler GET /api/download dengan query url, format, dan quality. Handler mengambil sumber tanpa watermark lalu menyalurkannya sebagai stream tanpa mengubah byte, dengan header Content-Disposition attachment berpola tiktok_{kodeVideo}_{kualitas}.{ekstensi}, Content-Type sesuai, dan Content-Length bila tersedia. Tangani pembatalan klien (AbortSignal) dan galat sumber dengan status HTTP serta pesan Indonesia. Route Handler dipisah tegas dari Server Action.

**Acceptance Criteria:**
- GET /api/download mengembalikan stream dengan header Content-Disposition berpola nama file yang benar
- Pembatalan dari klien menghentikan pengambilan sumber
- Parameter tidak valid mengembalikan status 400 dengan pesan bahasa Indonesia

**Prompt Siap Paste:**
```text
[Agent Target: Antigravity | Task T-05 | Fase 1: Route Handler GET /api/download dengan streaming]

**Role & Konteks**
Kamu adalah engineer fullstack senior. Proyek: "TikTok Downloader Tanpa Watermark" (Next.js App Router, TypeScript). Server tidak menyimpan file; ia hanya menyalurkan (proxy streaming) video tanpa watermark ke browser. Route Handler ini dipisah tegas dari Server Action `getVideoInfo` (`src/app/actions.ts`). Gunakan `parseTikTokUrl` (`src/lib/tiktok.ts`) dan `buildFileName` (`src/lib/format.ts`) dari T-03.

**Tugas Spesifik**
1. Buat `src/app/api/download/route.ts` dengan `export async function GET(request: Request)`. Set `export const dynamic = "force-dynamic"` dan runtime `nodejs`.
2. Baca query `url`, `format` (`mp4` | `mp3`), dan `quality` (`360p` | `540p` | `720p` | `1080p`; tidak wajib untuk mp3). Validasi semuanya; jika tidak valid, kembalikan JSON `{ message }` dengan status 400 dan pesan Indonesia (mis. "Parameter tidak valid: link TikTok tidak dikenali").
3. Resolusikan sumber file tanpa watermark lewat helper yang sama dengan adapter penyedia di T-04 (ekstrak ke modul bersama bila perlu, tanpa menduplikasi logika). Cegah SSRF: hanya ambil dari host yang diizinkan sesuai penyedia.
4. Ambil sumber dengan `fetch`, teruskan `request.signal` agar pembatalan klien menghentikan pengambilan sumber. Kembalikan `new Response(upstream.body, ...)` sebagai stream tanpa buffer penuh dan tanpa mengubah byte.
5. Header respons: `Content-Disposition: attachment; filename="tiktok_{kodeVideo}_{kualitas}.{ekstensi}"` (via `buildFileName`), `Content-Type` sesuai (`video/mp4` atau `audio/mpeg`), `Content-Length` bila tersedia dari sumber, serta `Cache-Control: no-store`.
6. Galat sumber: privat/dihapus (404 atau 403 dengan pesan Indonesia yang berbeda), jaringan terputus atau sumber gagal (502/504 dengan "Koneksi ke sumber terputus, coba lagi"). Abort dari klien jangan dicatat sebagai galat.
7. Tidak menulis file sementara ke disk dan tidak menyimpan URL pengguna.

**Kriteria Selesai**
- [ ] `GET /api/download` mengembalikan stream dengan `Content-Disposition` berpola nama file yang benar.
- [ ] Pembatalan klien menghentikan fetch ke sumber.
- [ ] Parameter tidak valid memberi status 400 dengan pesan Indonesia.
- [ ] Galat sumber dipetakan ke status HTTP dan pesan Indonesia yang sesuai.
- [ ] Tidak ada buffering penuh dan tidak ada penyimpanan di server.
- [ ] `npm run build` dan `npm run lint` lolos.

**Batasan Eksekusi**
- Kerjakan hanya Route Handler dan helper bersama yang diperlukan. Jangan membuat UI atau rate limit (itu T-06).
- Tangani semua jalur galat dengan respons terstruktur; sertakan catatan cara menguji manual dengan `curl -i` dan pembatalan.
- Verifikasi build dan lint.

Konteks File Referensi:
- Acuan Arsitektur & Alur: baca `FLOW.md` (User Flow, Peta Rute, dan ERD).
```

### [x] T-06: Pembatasan laju per IP

- **Kompleksitas:** MEDIUM
- **Rekomendasi Model:** Medium / Balanced Tier (Gemini Neon Medium / Pro, Claude Sonnet, GPT-4.1)
- **Alasan Pemilihan Model:** Logika terbatas tetapi perlu ketelitian pada jendela waktu dan integrasi di dua titik masuk.

Buat src/lib/rate-limit.ts berupa limiter in-memory per IP (sekitar 20 permintaan per menit) tanpa database dan tanpa menyimpan data selain jendela waktu sementara. Terapkan pada Server Action getVideoInfo dan Route Handler GET /api/download. Saat batas tercapai kembalikan pesan "Terlalu banyak permintaan, coba lagi dalam 30 detik" (HTTP 429 dengan header Retry-After untuk Route Handler).

**Acceptance Criteria:**
- Permintaan ke-21 dalam satu menit dari IP yang sama ditolak dengan pesan ramah
- Route Handler mengembalikan 429 dengan header Retry-After
- Penghitung otomatis kedaluwarsa setelah jendela waktu berakhir

**Prompt Siap Paste:**
```text
[Agent Target: Antigravity | Task T-06 | Fase 2: Pembatasan laju per IP]

**Role & Konteks**
Kamu adalah engineer backend senior. Proyek: "TikTok Downloader Tanpa Watermark" (Next.js App Router, TypeScript, Server Actions). Aplikasi tanpa database dan tanpa akun, jadi pembatas laju berupa penghitung in-memory per IP. Target: Server Action `getVideoInfo` (`src/app/actions.ts`) dan Route Handler `GET /api/download` (`src/app/api/download/route.ts`) dari T-04 dan T-05.

**Tugas Spesifik**
1. Buat `src/lib/rate-limit.ts` dengan limiter jendela tetap atau geser: `Map<string, { count, resetAt }>` di memori modul. Batas default 20 permintaan per 60 detik, bisa dikonfigurasi lewat konstanta.
2. Ekspor `checkRateLimit(ip: string)` yang mengembalikan `{ allowed: boolean, remaining: number, retryAfterSeconds: number }`. Entri otomatis kedaluwarsa saat jendela berakhir (hapus entri lama secara lazy saat dicek, ditambah pembersihan berkala yang tidak menahan proses tetap hidup, mis. `unref` pada timer, atau batasi ukuran Map).
3. Ekspor `getClientIp(headers)`: baca `x-forwarded-for` (ambil alamat pertama), lalu `x-real-ip`, dan fallback "unknown". Untuk Server Action gunakan `headers()` dari `next/headers`; untuk Route Handler pakai `request.headers`.
4. Terapkan di awal `getVideoInfo`: bila ditolak, kembalikan `{ ok: false, code: "RATE_LIMITED", message: "Terlalu banyak permintaan, coba lagi dalam 30 detik", retryAfterSeconds }`. Tambahkan `RATE_LIMITED` ke tipe kode galat.
5. Terapkan di awal `GET /api/download`: bila ditolak, kembalikan HTTP 429 dengan header `Retry-After` (detik) dan body JSON `{ message: "Terlalu banyak permintaan, coba lagi dalam 30 detik" }`.
6. Tidak menyimpan data selain IP, hitungan, dan waktu reset; tidak ada log IP.

**Kriteria Selesai**
- [ ] Permintaan ke-21 dalam satu menit dari IP yang sama ditolak dengan pesan ramah.
- [ ] Route Handler mengembalikan 429 dengan header `Retry-After`.
- [ ] Penghitung kedaluwarsa otomatis setelah jendela berakhir.
- [ ] Tidak ada database, file, atau penyimpanan eksternal.
- [ ] Memori tidak tumbuh tanpa batas.
- [ ] `npm run build` dan `npm run lint` lolos.

**Batasan Eksekusi**
- Kerjakan hanya limiter dan pemasangannya di dua titik tersebut. Jangan ubah logika bisnis lain.
- Tangani kasus IP tidak terdeteksi dan galat tak terduga dengan aman (jangan memblokir semua pengguna secara keliru).
- Catat keterbatasan: in-memory per instance, sehingga tidak berbagi antar instance serverless.
- Verifikasi build dan lint; uji dengan skrip singkat yang memanggil `checkRateLimit` 21 kali.

Konteks File Referensi:
- Acuan Arsitektur & Alur: baca `FLOW.md` (User Flow, Peta Rute, dan ERD).
```

## Fase 3: Antarmuka & Alur Utama

### [x] T-07: Halaman utama: input link, tempel clipboard, dan kartu pratinjau

- **Kompleksitas:** HIGH
- **Rekomendasi Model:** Balanced / UI Specialist Tier (Gemini Neon High / Pro, Claude Sonnet)
- **Alasan Pemilihan Model:** Antarmuka mobile-first utama dengan banyak status visual dan interaksi.

Bangun page.tsx satu layar dengan komponen LinkInput (fokus otomatis, validasi memakai parseTikTokUrl, teks bantuan "Salin link video dari TikTok, lalu tempel di sini"), tombol "Tempel dari Clipboard" (navigator.clipboard.readText lalu validasi langsung), dan PreviewCard yang memanggil getVideoInfo untuk menampilkan thumbnail, judul, kreator, durasi, FormatSelector (MP4 atau MP3), dan QualitySelector (360p, 540p, 720p, 1080p) dengan opsi tak tersedia nonaktif beserta alasannya dan perkiraan ukuran per opsi. Mobile-first mulai 360 px dengan tombol minimal 44 px.

**Acceptance Criteria:**
- Kolom link terfokus saat halaman dibuka dan tempel dari clipboard memvalidasi otomatis
- Pratinjau menampilkan thumbnail, judul, kreator, durasi, dan ukuran per opsi dalam format 8,4 MB
- Opsi kualitas tak tersedia tampil nonaktif dengan alasan
- Tata letak nyaman di lebar 360 px tanpa scroll horizontal

**Prompt Siap Paste:**
```text
[Agent Target: Antigravity | Task: T-07 | Halaman utama: input link, tempel clipboard, dan kartu pratinjau]

**Role & Konteks**
Kamu adalah Senior Frontend Engineer di proyek "TikTok Downloader Tanpa Watermark". Stack: Next.js App Router (terbaru), Tailwind CSS v4, Server Actions, IndexedDB untuk riwayat lokal. Tidak ada database, tidak ada login, dan server tidak menyimpan data. Server Action `getVideoInfo` di `actions.ts` sudah tersedia dari batch sebelumnya dan mengembalikan metadata (thumbnail, judul, kreator, durasi, daftar kualitas tersedia). Fungsi `parseTikTokUrl` menvalidasi host tiktok.com, vt.tiktok.com, dan vm.tiktok.com. Halaman ini adalah layar tunggal untuk satu tugas: tempel link, pilih format dan kualitas, lalu unduh. Seluruh teks UI berbahasa Indonesia.

**Tugas Spesifik**
1. Buat atau rapikan `src/app/page.tsx` sebagai satu layar berisi LinkInput, tombol tempel, dan PreviewCard. Gunakan Client Component hanya pada bagian interaktif.
2. Buat `src/components/LinkInput.tsx`:
   - Fokus otomatis saat halaman dibuka (`autoFocus` atau `useEffect` + ref).
   - Validasi dengan `parseTikTokUrl` saat input berubah. Tampilkan galat inline "Ini bukan link TikTok. Salin link dari tombol Bagikan di TikTok." untuk link non-TikTok.
   - Teks bantuan: "Salin link video dari TikTok, lalu tempel di sini".
3. Buat tombol "Tempel dari Clipboard": panggil `navigator.clipboard.readText()`, isi input, lalu langsung validasi. Tangani izin ditolak atau API tidak tersedia dengan pesan Indonesia yang jelas dan sarankan tempel manual.
4. Buat `src/components/PreviewCard.tsx`: setelah link valid, panggil `getVideoInfo` dan tampilkan thumbnail (pakai `next/image` atau `img` dengan dimensi tetap), judul, kreator, dan durasi (format 00:45).
5. Buat `src/components/FormatSelector.tsx` (MP4 atau MP3, default MP4) dan `src/components/QualitySelector.tsx` (360p, 540p, 720p, 1080p). Opsi kualitas yang tidak ada di daftar tersedia tampil nonaktif dengan keterangan "Tidak tersedia untuk video ini". Tiap opsi menampilkan perkiraan ukuran dengan format Indonesia, misalnya "8,4 MB". Buat util `formatBytes` di `src/lib/format.ts` bila belum ada.
6. Mobile-first mulai lebar 360 px: semua tombol dan target sentuh minimal 44 px (`min-h-11`), tanpa scroll horizontal.
7. State UI: loading (skeleton pratinjau), empty (belum ada link), error (galat getVideoInfo ditampilkan dalam bahasa Indonesia).

**Kriteria Selesai**
- [ ] Kolom link terfokus saat halaman dibuka.
- [ ] Tempel dari clipboard mengisi dan memvalidasi otomatis.
- [ ] Pratinjau menampilkan thumbnail, judul, kreator, durasi, dan ukuran per opsi dalam format "8,4 MB".
- [ ] Opsi kualitas tak tersedia tampil nonaktif beserta alasannya.
- [ ] Tata letak nyaman di 360 px tanpa scroll horizontal, tombol minimal 44 px.
- [ ] Loading, empty, dan error state tertangani.

**Batasan Eksekusi**
- Kerjakan hanya cakupan T-07. Jangan mengerjakan logika unduhan (T-08), riwayat (T-09), atau PWA (T-10).
- Jangan menambah dependensi tanpa alasan kuat.
- Jangan pakai karakter em dash di teks UI maupun kode.
- Jalankan `npm run lint` dan `npm run build`, perbaiki semua galat sebelum selesai.

Konteks File Referensi:
- Acuan UX & UI: baca `DESIGN.md` (inventaris layar, state matrix, dan delegasi/aturan visual agent).
```

### [x] T-08: Alur unduhan: progres, Batalkan, dan pesan galat

- **Kompleksitas:** HIGH
- **Rekomendasi Model:** High / XHigh Reasoning Tier (Gemini Hydrogen XHigh / Pro High, Claude Opus / Sonnet Thinking, o3 / o4-mini)
- **Alasan Pemilihan Model:** Menggabungkan streaming klien, pembatalan, dan konsistensi status riwayat yang rawan kondisi balapan.

Buat DownloadButton dan hook useDownload yang memanggil GET /api/download dengan fetch streaming, membaca ReadableStream untuk indikator progres, mendukung tombol "Batalkan" lewat AbortController, lalu menyimpan Blob sebagai file bernama tiktok_{kodeVideo}_{kualitas}.{ekstensi}. Item riwayat disimpan ke IndexedDB (downloads) berstatus selesai hanya jika seluruh byte diterima, serta gagal atau dibatalkan pada kasus lain. Tampilkan komponen ErrorMessage berbahasa Indonesia untuk link tidak valid, video privat, video dihapus, dan jaringan terputus.

**Acceptance Criteria:**
- Progres tampil selama unduhan dan Batalkan menghentikan unduhan serta mencatat status dibatalkan
- Status selesai hanya dicatat jika ukuran byte yang diterima lengkap
- Setiap jenis galat menampilkan pesan Indonesia yang spesifik
- Dari tempel link sampai unduhan dimulai maksimal 3 ketukan

**Prompt Siap Paste:**
```text
[Agent Target: Antigravity | Task: T-08 | Alur unduhan: progres, Batalkan, dan pesan galat]

**Role & Konteks**
Kamu adalah Senior Fullstack Engineer di proyek "TikTok Downloader Tanpa Watermark". Stack: Next.js App Router, Tailwind CSS v4, Server Actions, IndexedDB. Route Handler `GET /api/download` menyalurkan file video tanpa watermark ke browser. Riwayat disimpan di IndexedDB, object store `downloads` (judul, kualitas, tanggal, ukuran, status, sourceUrl). Komponen PreviewCard, FormatSelector, dan QualitySelector dari T-07 sudah ada. Tidak ada data pengguna di server.

**Tugas Spesifik**
1. Buat hook `src/hooks/useDownload.ts`:
   - Memanggil `GET /api/download` dengan `fetch` streaming, membaca `response.body.getReader()` dan mengakumulasi chunk.
   - State: `idle | downloading | done | error | cancelled`, `receivedBytes`, `totalBytes` (dari header `Content-Length`).
   - `AbortController` untuk fungsi `cancel()`.
   - Setelah selesai, buat `Blob` dan simpan lewat anchor download dengan nama `tiktok_{kodeVideo}_{kualitas}.{ekstensi}` (ekstensi mp4 atau mp3). Tidak ada file setengah jadi saat dibatalkan.
2. Catat riwayat ke IndexedDB store `downloads` (buat helper `src/lib/db.ts` bila belum ada): status `selesai` hanya jika `receivedBytes` sama dengan `totalBytes` (seluruh byte diterima), status `dibatalkan` saat Abort, status `gagal` untuk kasus lain.
3. Buat `src/components/DownloadButton.tsx`: tombol "Unduh", saat berjalan tampil progres "Mengunduh 3,2 dari 8,4 MB" (progress bar beraksesibilitas `role="progressbar"`) dan tombol "Batalkan". Setelah selesai tampil "Tersimpan: tiktok_ZSabc123_720p.mp4" dan tombol "Unduh video lain".
4. Buat `src/components/ErrorMessage.tsx` dengan pesan Indonesia spesifik: link tidak valid, "Video ini privat sehingga tidak bisa diunduh", "Video tidak ditemukan, mungkin sudah dihapus", dan "Koneksi terputus" dengan tombol "Coba lagi". Petakan kode galat dari respons API ke pesan ini.
5. Pastikan dari tempel link sampai unduhan dimulai maksimal 3 ketukan.

**Kriteria Selesai**
- [ ] Progres tampil selama unduhan.
- [ ] Batalkan menghentikan unduhan dan mencatat status dibatalkan tanpa file tersimpan.
- [ ] Status selesai hanya dicatat bila byte diterima lengkap.
- [ ] Tiap jenis galat menampilkan pesan Indonesia yang spesifik.
- [ ] Nama file sesuai format `tiktok_{kodeVideo}_{kualitas}.{ekstensi}`.
- [ ] Loading, empty, dan error state tertangani, tombol minimal 44 px.

**Batasan Eksekusi**
- Fokus cakupan T-08. Jangan membangun UI daftar riwayat (T-09) atau fitur kenyamanan (T-10).
- Jangan simpan link atau file di server. Tidak ada em dash di teks.
- Jalankan `npm run lint` dan `npm run build`, perbaiki semua galat.

Konteks File Referensi:
- Acuan Arsitektur & Alur: baca `FLOW.md` (User Flow, Peta Rute, dan ERD).
- Acuan UX & UI: baca `DESIGN.md` (inventaris layar, state matrix, dan delegasi/aturan visual agent).
```

### [x] T-09: Riwayat unduhan dan preferensi terakhir

- **Kompleksitas:** MEDIUM
- **Rekomendasi Model:** Balanced / UI Specialist Tier (Gemini Neon High / Pro, Claude Sonnet)
- **Alasan Pemilihan Model:** Komponen UI berbasis daftar dengan interaksi sederhana di atas lapisan data yang sudah ada.

Buat komponen HistoryList yang membaca object store downloads (20 terbaru: judul, kualitas, tanggal lokal, ukuran), tombol unduh ulang satu ketukan yang memakai sourceUrl, hapus satu item, dan hapus semua dengan dialog konfirmasi, serta keterangan "Belum ada unduhan" saat kosong. Simpan dan terapkan defaultFormat dan defaultQuality dari object store preferences pada FormatSelector dan QualitySelector. Tangani penamaan duplikat saat file dengan nama sama diunduh ulang.

**Acceptance Criteria:**
- Riwayat menampilkan maksimal 20 item dan unduh ulang bekerja satu ketukan
- Hapus satu item dan hapus semua meminta konfirmasi lebih dulu
- Format dan kualitas terakhir terpilih otomatis setelah muat ulang halaman

**Prompt Siap Paste:**
```text
[Agent Target: Antigravity | Task: T-09 | Riwayat unduhan dan preferensi terakhir]

**Role & Konteks**
Kamu adalah Senior Frontend Engineer di proyek "TikTok Downloader Tanpa Watermark". Stack: Next.js App Router, Tailwind CSS v4, IndexedDB. Object store `downloads` menyimpan riwayat (judul, kualitas, tanggal, ukuran, status, sourceUrl) dan object store `preferences` menyimpan `defaultFormat` dan `defaultQuality`. Helper `src/lib/db.ts` dan hook `useDownload` dari T-08 sudah ada. Komponen FormatSelector dan QualitySelector dari T-07 sudah ada.

**Tugas Spesifik**
1. Buat `src/components/HistoryList.tsx`: baca store `downloads`, urutkan terbaru, tampilkan maksimal 20 item (judul, kualitas, tanggal lokal, ukuran format "8,4 MB", badge status).
2. Tombol "Unduh ulang" satu ketukan yang memakai `sourceUrl` dan menjalankan `useDownload`.
3. Hapus satu item (ikon tempat sampah) dan "Hapus Semua Riwayat", keduanya lewat dialog konfirmasi ("Hapus dari riwayat?"). Gunakan `<dialog>` atau komponen modal dengan fokus terjebak dan tombol Escape.
4. Keterangan "Belum ada unduhan" saat kosong, skeleton saat memuat, pesan galat Indonesia bila IndexedDB gagal dibuka.
5. Buat `src/lib/preferences.ts` untuk simpan dan baca `defaultFormat` dan `defaultQuality` di store `preferences`. Terapkan sebagai nilai awal FormatSelector dan QualitySelector, simpan saat pengguna mengubah pilihan. Bila kualitas tersimpan tidak tersedia untuk video, pilih kualitas tertinggi yang tersedia.
6. Tangani nama duplikat: bila file bernama sama diunduh ulang, tambahkan sufiks, misalnya `tiktok_ZSabc123_720p (2).mp4`, di fungsi penamaan yang dipakai `useDownload`.

**Kriteria Selesai**
- [ ] Riwayat maksimal 20 item dan unduh ulang bekerja satu ketukan.
- [ ] Hapus satu dan hapus semua meminta konfirmasi lebih dulu.
- [ ] Format dan kualitas terakhir terpilih otomatis setelah muat ulang.
- [ ] Penamaan duplikat tidak menimpa file.
- [ ] Loading, empty, dan error state tertangani, tombol minimal 44 px.

**Batasan Eksekusi**
- Fokus cakupan T-09. Jangan mengerjakan tanggal relatif, salin link, atau PWA (T-10).
- Tanpa em dash. Jalankan `npm run lint` dan `npm run build`, perbaiki semua galat.

Konteks File Referensi:
- Acuan UX & UI: baca `DESIGN.md` (inventaris layar, state matrix, dan delegasi/aturan visual agent).
```

## Fase 4: Validasi & Finishing

### [x] T-10: Fitur kenyamanan ringan dan halaman Cara Pakai

- **Kompleksitas:** LOW
- **Rekomendasi Model:** Fast / Flash Tier (Gemini Flash / Flash Lite, Claude Haiku, GPT-4.1 mini)
- **Alasan Pemilihan Model:** Fitur kecil berprioritas rendah dengan logika sederhana dan terisolasi.

Tambahkan deteksi link TikTok di clipboard saat halaman dibuka dengan saran "Tempel link yang disalin?", tanggal relatif di HistoryList ("Hari ini, 08.15 WIB", "Kemarin"), tombol salin ulang sourceUrl dari item riwayat, halaman src/app/cara-pakai/page.tsx berisi 3 langkah dan pertanyaan umum, serta manifest.webmanifest dasar agar bisa dipasang ke layar utama (PWA dasar).

**Acceptance Criteria:**
- Saran tempel muncul hanya jika clipboard berisi link TikTok valid
- Riwayat menampilkan label Hari ini atau Kemarin sesuai tanggal lokal
- Halaman /cara-pakai dapat dibuka dan manifest valid di Chrome Android

**Prompt Siap Paste:**
```text
[Agent Target: Antigravity | Task: T-10 | Fitur kenyamanan ringan dan halaman Cara Pakai]

**Role & Konteks**
Kamu adalah Senior Frontend Engineer di proyek "TikTok Downloader Tanpa Watermark". Stack: Next.js App Router, Tailwind CSS v4, IndexedDB. Komponen LinkInput, HistoryList, dan `parseTikTokUrl` sudah ada dari task sebelumnya. Item riwayat di store `downloads` punya `sourceUrl` dan tanggal.

**Tugas Spesifik**
1. Deteksi clipboard saat halaman dibuka: di LinkInput atau komponen `ClipboardSuggestion.tsx`, baca `navigator.clipboard.readText()` bila diizinkan, dan tampilkan saran "Tempel link yang disalin?" hanya jika isi lolos `parseTikTokUrl`. Bila izin ditolak atau API tidak ada, diamkan tanpa galat. Tombol saran minimal 44 px.
2. Tanggal relatif di HistoryList lewat util `formatRelativeDate` di `src/lib/format.ts`: "Hari ini, 08.15 WIB", "Kemarin", dan tanggal lengkap seperti "26 Des 2026, 19.30 WIB" untuk lainnya, berdasarkan tanggal lokal.
3. Tombol "Salin link" di tiap item riwayat memakai `navigator.clipboard.writeText(sourceUrl)` dengan umpan balik "Link disalin" dan penanganan gagal.
4. Buat `src/app/cara-pakai/page.tsx`: 3 langkah singkat (salin link, tempel, unduh) dan bagian pertanyaan umum (mis. apakah gratis, apakah data disimpan, mengapa video privat gagal). Tambahkan tautan ke halaman ini dari halaman utama.
5. Buat `src/app/manifest.ts` atau `public/manifest.webmanifest` dasar (name, short_name, start_url, display standalone, theme_color, ikon 192 dan 512 px) dan tautkan di metadata layout agar bisa dipasang di Chrome Android.

**Kriteria Selesai**
- [ ] Saran tempel muncul hanya bila clipboard berisi link TikTok valid.
- [ ] Riwayat menampilkan "Hari ini" atau "Kemarin" sesuai tanggal lokal.
- [ ] Salin link item riwayat berfungsi.
- [ ] `/cara-pakai` dapat dibuka dan manifest valid di Chrome Android.
- [ ] Semua teks berbahasa Indonesia.

**Batasan Eksekusi**
- Fokus cakupan T-10, tanpa service worker kompleks. Tangani loading, empty, dan error state.
- Tanpa em dash. Jalankan `npm run lint` dan `npm run build`.

Konteks File Referensi:
- Acuan UX & UI: baca `DESIGN.md` (inventaris layar, state matrix, dan delegasi/aturan visual agent).
```

### [x] T-11: Validasi performa, privasi, dan aksesibilitas mobile

- **Kompleksitas:** MEDIUM
- **Rekomendasi Model:** Medium / Balanced Tier (Gemini Neon Medium / Pro, Claude Sonnet, GPT-4.1)
- **Alasan Pemilihan Model:** Audit lintas bidang dan penulisan pengujian yang memerlukan pemahaman menyeluruh namun tidak menuntut desain baru.

Audit bundle JavaScript halaman utama di bawah 150 KB gzip, pemuatan halaman pertama di bawah 2 detik, dan pratinjau di bawah 4 detik pada 4G. Pastikan tidak ada pelacak pihak ketiga, tidak ada penyimpanan link atau file di server, dan seluruh teks antarmuka berbahasa Indonesia. Periksa target sentuh minimal 44 px, kontras, fokus keyboard, dan tata letak di 360 px sampai desktop. Tambahkan pengujian unit untuk parseTikTokUrl, format ukuran dan tanggal, serta limiter.

**Acceptance Criteria:**
- npm run build sukses dan bundle JS halaman utama di bawah 150 KB gzip
- Pengujian unit untuk validasi link, format, dan limiter lulus
- Tidak ada skrip pihak ketiga dan semua tombol berukuran minimal 44 px

**Prompt Siap Paste:**
```text
[Agent Target: Antigravity | Task: T-11 | Validasi performa, privasi, dan aksesibilitas mobile]

**Role & Konteks**
Kamu adalah Senior QA/Performance Engineer di proyek "TikTok Downloader Tanpa Watermark". Stack: Next.js App Router, Tailwind CSS v4, Server Actions (`getVideoInfo` di `actions.ts`), Route Handler `GET /api/download`, IndexedDB. Fungsi yang diuji: `parseTikTokUrl`, `formatBytes`, `formatRelativeDate`, dan limiter laju per IP di server.

**Tugas Spesifik**
1. Audit bundle: jalankan `npm run build`, ukur JS halaman utama dan pastikan di bawah 150 KB gzip. Bila lebih, lakukan code splitting (`next/dynamic` untuk HistoryList atau dialog) dan buang dependensi berat.
2. Periksa pemuatan halaman pertama di bawah 2 detik dan pratinjau di bawah 4 detik pada throttling 4G (Lighthouse atau DevTools). Catat hasil di `docs/audit.md`.
3. Privasi: pastikan tidak ada skrip atau pelacak pihak ketiga (cek `layout.tsx`, network log), tidak ada penyimpanan link atau file di server (cek `/api/download` dan `actions.ts`, tidak ada log URL), dan seluruh teks UI berbahasa Indonesia.
4. Aksesibilitas: target sentuh minimal 44 px, kontras WCAG AA, fokus keyboard terlihat dan urutan tab logis, label ARIA pada input dan progres, tata letak benar di 360 px sampai desktop tanpa scroll horizontal. Perbaiki temuan.
5. Tambahkan pengujian unit (Vitest atau Jest, pilih yang paling ringan) untuk `parseTikTokUrl` (host valid, link pendek, non-TikTok, string kosong), format ukuran dan tanggal (koma desimal Indonesia, Hari ini, Kemarin), dan limiter (20 permintaan per menit lalu blokir 30 detik). Tambahkan skrip `npm test`.

**Kriteria Selesai**
- [ ] `npm run build` sukses dan bundle JS halaman utama di bawah 150 KB gzip.
- [ ] Pengujian unit validasi link, format, dan limiter lulus.
- [ ] Tidak ada skrip pihak ketiga, semua tombol minimal 44 px.
- [ ] Temuan audit tercatat dan diperbaiki.

**Batasan Eksekusi**
- Fokus validasi dan perbaikan temuan, jangan menambah fitur baru. Tanpa em dash.
- Jalankan `npm run lint`, `npm test`, dan `npm run build`.

Konteks File Referensi:
- Acuan UX & UI: baca `DESIGN.md` (inventaris layar, state matrix, dan delegasi/aturan visual agent).
```

### [x] T-12: Uji alur end-to-end dan perapian galat

- **Kompleksitas:** MEDIUM
- **Rekomendasi Model:** Medium / Balanced Tier (Gemini Neon Medium / Pro, Claude Sonnet, GPT-4.1)
- **Alasan Pemilihan Model:** Verifikasi lintas fitur dan perbaikan bug terarah yang tidak memerlukan penalaran arsitektur baru.

Verifikasi skenario Dimas: tempel https://vt.tiktok.com/ZSabc123/, lihat pratinjau, pilih MP4 720p, tekan Unduh, dan hasilkan tiktok_ZSabc123_720p.mp4. Uji juga alur MP3, pembatalan, link tidak valid, video privat atau dihapus, jaringan terputus, batas laju, dan unduh ulang dari riwayat. Perbaiki bug yang ditemukan dan pastikan pesan galat konsisten berbahasa Indonesia.

**Acceptance Criteria:**
- Skenario utama Dimas selesai dengan nama file yang benar dan riwayat berstatus selesai
- Semua jalur galat dan pembatalan menampilkan pesan yang tepat tanpa crash
- Unduh ulang dari riwayat menghasilkan file valid

**Prompt Siap Paste:**
```text
[Agent Target: Antigravity | Task: T-12 | Uji alur end-to-end dan perapian galat]

**Role & Konteks**
Kamu adalah Senior QA Engineer di proyek "TikTok Downloader Tanpa Watermark". Stack: Next.js App Router, Tailwind CSS v4, Server Actions (`getVideoInfo`), Route Handler `GET /api/download`, IndexedDB (store `downloads` dan `preferences`). Komponen: LinkInput, PreviewCard, FormatSelector, QualitySelector, DownloadButton, `useDownload`, ErrorMessage, HistoryList.

**Tugas Spesifik**
1. Verifikasi skenario Dimas: tempel `https://vt.tiktok.com/ZSabc123/`, lihat pratinjau, pilih MP4 720p, tekan Unduh, hasilkan `tiktok_ZSabc123_720p.mp4`, dan riwayat berstatus selesai. Gunakan mock penyedia pihak ketiga bila perlu. Boleh tambahkan Playwright bila belum ada.
2. Uji alur MP3, pembatalan (status dibatalkan, tanpa file setengah jadi), link tidak valid (contoh instagram.com), video privat, video dihapus, jaringan terputus (tombol "Coba lagi", status gagal), batas laju ("Terlalu banyak permintaan, coba lagi dalam 30 detik" dan tombol Unduh nonaktif sementara), video hanya sampai 540p, serta unduh ulang dari riwayat.
3. Perbaiki bug yang ditemukan dan seragamkan semua pesan galat ke bahasa Indonesia di satu sumber (mis. `src/lib/errors.ts`).
4. Pastikan tidak ada crash atau galat konsol tak tertangani pada tiap jalur. Catat hasil di `docs/e2e-report.md`.

**Kriteria Selesai**
- [ ] Skenario Dimas selesai dengan nama file benar dan riwayat berstatus selesai.
- [ ] Semua jalur galat dan pembatalan menampilkan pesan tepat tanpa crash.
- [ ] Unduh ulang dari riwayat menghasilkan file valid.
- [ ] Semua pesan galat konsisten berbahasa Indonesia.

**Batasan Eksekusi**
- Fokus pengujian dan perbaikan bug, jangan tambah fitur baru. Pastikan loading, empty, dan error state tetap benar. Tanpa em dash.
- Jalankan `npm run lint`, `npm test`, dan `npm run build` hingga bersih.
```
