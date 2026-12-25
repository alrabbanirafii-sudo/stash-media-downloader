# PRD: TikTok Downloader Tanpa Watermark

## 1. Overview

### Masalah yang Diselesaikan

Video TikTok yang disimpan lewat tombol bawaan aplikasi selalu membawa watermark logo dan nama akun di pojok layar. Hasilnya mengganggu saat video dipakai ulang, misalnya dikirim ke grup WhatsApp keluarga, dipakai sebagai bahan presentasi di kantor, atau diarsipkan sebagai referensi resep.

Cara yang ada sekarang bermasalah:
- Situs pengunduh yang ada penuh iklan pop-up dan tombol unduh palsu.
- Pengguna sering tidak tahu apakah file yang didapat berkualitas HD atau sudah dikompres.
- Hanya sedikit situs yang memberi pilihan format (MP4 video atau MP3 audio saja).
- Kesalahan link (misalnya link pendek `vt.tiktok.com` yang kedaluwarsa) hanya memunculkan halaman kosong tanpa penjelasan.

### Tujuan Utama v1

Pengguna umum dapat menempel satu link TikTok, memilih format dan kualitas, lalu mendapat file tanpa watermark di perangkatnya dalam waktu singkat.

Momen utama saat aplikasi dibuka: Dimas membuka aplikasi di Chrome Android pada Sabtu, 26 Desember 2026 pukul 08.15 WIB. Kolom tempel link sudah fokus dan ada tombol "Tempel dari Clipboard". Dimas menempel `https://vt.tiktok.com/ZSabc123/`, melihat pratinjau (thumbnail, judul, nama kreator, durasi 00:45, perkiraan ukuran 8,4 MB), memilih MP4 720p, menekan "Unduh", dan file `tiktok_ZSabc123_720p.mp4` tersimpan di folder Unduhan.

Ukuran keberhasilan v1:
- Dari tempel link sampai unduhan dimulai maksimal 3 ketukan.
- Pratinjau muncul kurang dari 4 detik pada jaringan 4G.
- Minimal 90% link publik valid berhasil diunduh tanpa watermark.

### Prinsip Produk

1. **Satu layar, satu tugas.** Halaman utama hanya berisi kolom link, pilihan format dan kualitas, serta tombol Unduh. Tidak ada login, tidak ada iklan pop-up.
2. **Jujur soal hasil.** Pengguna selalu melihat resolusi dan perkiraan ukuran file sebelum menekan Unduh. Jika video tidak bisa diunduh (privat, dihapus, dibatasi wilayah), alasannya ditulis jelas dalam bahasa Indonesia.
3. **Tidak menyimpan apa pun di server.** Link dan file hanya diproses sementara. Riwayat unduhan ada di perangkat pengguna sendiri (IndexedDB) sehingga tidak ada akun dan tidak ada data pribadi yang terkumpul.

---

## 2. Requirements

### Kebutuhan Pengguna

Sumber kebenaran data: IndexedDB di browser pengguna, hanya untuk riwayat unduhan dan preferensi. Server tidak memiliki database. Server hanya mengambil metadata dan menyalurkan (stream) file video secara sementara.

- Pengguna dapat menempel link TikTok ke satu kolom input, baik lewat tempel manual maupun tombol "Tempel dari Clipboard".
- Aplikasi menerima format link `https://www.tiktok.com/@akun/video/ID`, `https://vt.tiktok.com/KODE/`, `https://vm.tiktok.com/KODE/`, dan `https://www.tiktok.com/t/KODE/`.
- Aplikasi memvalidasi link sebelum diproses dan menampilkan pesan jelas jika bukan link TikTok.
- Setelah link valid, aplikasi menampilkan pratinjau: thumbnail, judul, nama kreator, durasi, dan daftar opsi unduhan.
- Pengguna memilih format: MP4 (video) atau MP3 (audio saja).
- Untuk MP4, pengguna memilih kualitas: 360p, 540p, 720p, atau 1080p, hanya yang tersedia dari sumber. Opsi yang tidak tersedia ditampilkan nonaktif beserta alasannya.
- Setiap opsi menampilkan perkiraan ukuran file, misalnya "MP4 720p, 8,4 MB".
- Tombol "Unduh" memulai pengunduhan file tanpa watermark dengan nama berpola `tiktok_{kodeVideo}_{kualitas}.{ekstensi}`.
- Selama proses, pengguna melihat indikator progres dan tombol "Batalkan".
- Pengguna dapat melihat riwayat 20 unduhan terakhir (judul, kualitas, tanggal, ukuran) dan mengunduh ulang dari riwayat.
- Pengguna dapat menghapus satu item riwayat atau seluruh riwayat.
- Preferensi terakhir (format dan kualitas) diingat untuk unduhan berikutnya.

Tabel penyimpanan lokal (IndexedDB, object store `downloads`):

| Field | Tipe | Kegunaan |
| :--- | :--- | :--- |
| id | string (UUID) | Pengenal unik item riwayat |
| sourceUrl | string | Link TikTok asli yang ditempel |
| videoCode | string | Kode video, dipakai pada nama file, misal `ZSabc123` |
| title | string | Judul video untuk tampilan riwayat |
| creatorName | string | Nama kreator, misal `@dapurbunda` |
| thumbnailUrl | string | Gambar pratinjau di riwayat |
| format | "mp4" atau "mp3" | Format yang dipilih |
| quality | string atau null | Kualitas video, misal `720p`, null untuk MP3 |
| fileSizeBytes | number | Ukuran file untuk ditampilkan, misal 8,4 MB |
| status | "selesai", "gagal", atau "dibatalkan" | Hasil akhir unduhan |
| createdAt | string (ISO 8601 dengan offset +07:00) | Waktu unduhan, ditampilkan dalam zona waktu lokal |

Object store `preferences`: `defaultFormat` (string, format awal), `defaultQuality` (string, kualitas awal).

### Kebutuhan Non-Fungsional

- **Performa:** pratinjau muncul kurang dari 4 detik (4G), halaman pertama dimuat kurang dari 2 detik, bundle JavaScript halaman utama di bawah 150 KB gzip.
- **Mobile-first:** didesain mulai lebar 360 px, tombol minimal 44 px, kolom link dan tombol Unduh terjangkau satu tangan, tetap nyaman di desktop.
- **Integritas data:** file yang diunduh tidak diubah, diproses ulang, atau diberi tambahan apa pun selain pengambilan sumber tanpa watermark. Item riwayat hanya berstatus "selesai" jika seluruh byte sudah diterima.
- **Zona waktu lokal:** tanggal ditampilkan sesuai perangkat (WIB, WITA, atau WIT), contoh "26 Des 2026, 08.15 WIB". Ukuran memakai koma desimal ala Indonesia (8,4 MB).
- **Privasi:** server tidak menyimpan link, file, maupun alamat IP selain log standar hosting. Tanpa login dan tanpa pelacak pihak ketiga.
- **Ketahanan:** pembatasan laju per IP (misalnya 20 permintaan per menit) agar layanan tidak disalahgunakan, dengan pesan ramah saat batas tercapai.
- **Bahasa:** seluruh antarmuka dan pesan galat berbahasa Indonesia.
- **Arsitektur teknis:** Next.js App Router dan Tailwind CSS v4 (konfigurasi lewat CSS, tanpa `tailwind.config.js`). Server Action di `actions.ts` dipakai untuk mengambil metadata video dari link. Penyaluran file video memakai Route Handler HTTP `GET /api/download` di `src/app/api/download/route.ts` karena butuh respons stream dengan header `Content-Disposition`.

### Di Luar Cakupan Versi Pertama

Ditunda ke v2:
- Akun pengguna, login, dan sinkronisasi riwayat antar perangkat.
- Unduhan massal (banyak link sekaligus) dan unduh seluruh video dari satu profil kreator.
- Ekstensi browser dan aplikasi Android/iOS native.
- Unduh video privat atau yang butuh login TikTok.
- Pengunduh slideshow foto, unduh cover atau subtitle terpisah.
- Pengeditan video (pemotongan, kompresi ulang, penggabungan).
- Dukungan platform lain (Instagram Reels, YouTube Shorts).
- Mode gelap otomatis, bahasa selain Indonesia, dan Web Share Target.

---

## 3. Core Features

### Fase 1: Fondasi MVP

- [high] Kolom input link TikTok dengan validasi format (tiktok.com, vt.tiktok.com, vm.tiktok.com).
- [high] Tombol "Tempel dari Clipboard" yang membaca clipboard lalu langsung memvalidasi.
- [high] Server Action `getVideoInfo` di `actions.ts` untuk mengambil metadata (thumbnail, judul, kreator, durasi, daftar kualitas tersedia).
- [high] Kartu pratinjau video beserta pilihan format (MP4 atau MP3) dan kualitas (360p, 540p, 720p, 1080p) dengan perkiraan ukuran file.
- [high] Tombol "Unduh" yang memanggil Route Handler `GET /api/download` dan menyimpan file tanpa watermark.
- [high] Indikator progres dan tombol "Batalkan" selama unduhan.
- [high] Pesan galat berbahasa Indonesia untuk link tidak valid, video privat, video dihapus, dan jaringan terputus.

### Fase 2: Kelengkapan & Pengelolaan

- [medium] Riwayat 20 unduhan terakhir di IndexedDB (judul, kualitas, tanggal, ukuran).
- [medium] Unduh ulang dari riwayat dengan satu ketukan.
- [medium] Hapus satu item riwayat atau seluruh riwayat dengan konfirmasi.
- [medium] Preferensi format dan kualitas terakhir diingat otomatis.
- [medium] Pembatasan laju per IP dengan pesan "Terlalu banyak permintaan, coba lagi dalam 30 detik".
- [medium] Penamaan file otomatis `tiktok_{kodeVideo}_{kualitas}.{ekstensi}` dan penanganan nama duplikat.

### Fase 3: Kenyamanan Ringan

- [low] Deteksi otomatis link TikTok di clipboard saat halaman dibuka, dengan saran "Tempel link yang disalin?".
- [low] Bisa dipasang ke layar utama (PWA dasar) agar terbuka seperti aplikasi.
- [low] Tampilan tanggal relatif di riwayat ("Hari ini, 08.15 WIB", "Kemarin").
- [low] Halaman "Cara Pakai" singkat berisi 3 langkah dan pertanyaan umum.
- [low] Tombol salin ulang link asli dari item riwayat.

---

## 4. User Flow

1. **Alur Pertama Kali Membuka**
   1. Dimas membuka aplikasi di Chrome Android pada Sabtu, 26 Desember 2026 pukul 08.15 WIB.
   2. Halaman menampilkan satu kolom link yang sudah fokus, tombol "Tempel dari Clipboard", dan teks bantuan "Salin link video dari TikTok, lalu tempel di sini".
   3. Riwayat kosong, jadi ditampilkan keterangan "Belum ada unduhan".
   4. Dimas menekan "Tempel dari Clipboard" dan link `https://vt.tiktok.com/ZSabc123/` terisi.
   5. Aplikasi memvalidasi link lalu menampilkan pratinjau dalam kurang dari 4 detik.

2. **Aksi Utama: Unduh Video Tanpa Watermark**
   1. Rina menempel link video resep sambal dari kreator `@dapurbunda` (durasi 00:45).
   2. Kartu pratinjau muncul. Pilihan default MP4, dan Rina memilih kualitas 720p ("MP4 720p, 8,4 MB").
   3. Rina menekan "Unduh". Progres tampil: "Mengunduh 3,2 dari 8,4 MB".
   4. Setelah selesai muncul pesan "Tersimpan: tiktok_ZSabc123_720p.mp4" dan tombol "Unduh video lain".
   5. Item baru masuk ke riwayat dengan status selesai dan waktu "26 Des 2026, 19.30 WIB".
   6. Jika Rina menekan "Batalkan" di tengah jalan, proses berhenti, item riwayat berstatus "dibatalkan", dan tidak ada file setengah jadi tersimpan.

3. **Pengelolaan Riwayat dan Edit Preferensi**
   1. Budi, pegawai kantor di Surabaya, membuka riwayat dan melihat 12 unduhan.
   2. Ia mengetuk "Unduh ulang" pada video tutorial Excel, 1080p, 24,6 MB, dan unduhan langsung berjalan memakai link asli.
   3. Ia menghapus satu item lama lewat ikon tempat sampah, lalu muncul konfirmasi "Hapus dari riwayat?".
   4. Ia mengganti pilihan ke MP3 untuk video podcast. Aplikasi mengingat pilihan itu, sehingga unduhan berikutnya langsung dimulai dengan MP3.
   5. Di akhir, Budi menekan "Hapus Semua Riwayat" dan setelah konfirmasi, store `downloads` di IndexedDB dikosongkan.

4. **Penanganan Link Bermasalah dan Pembatasan**
   1. Sari menempel link `https://www.instagram.com/reel/xyz`. Aplikasi menampilkan "Ini bukan link TikTok. Salin link dari tombol Bagikan di TikTok."
   2. Sari menempel link video privat. Server Action mengembalikan galat dan aplikasi menulis "Video ini privat sehingga tidak bisa diunduh".
   3. Sari menempel link video yang sudah dihapus kreator. Aplikasi menampilkan "Video tidak ditemukan, mungkin sudah dihapus".
   4. Saat sinyal terputus di tengah unduhan 1080p, aplikasi menampilkan "Koneksi terputus" dan tombol "Coba lagi". Item riwayat berstatus "gagal" dan tidak dihitung sebagai unduhan selesai.
   5. Setelah 20 permintaan dalam satu menit dari jaringan yang sama, muncul "Terlalu banyak permintaan, coba lagi dalam 30 detik" dan tombol Unduh dinonaktifkan sementara.
   6. Jika video hanya tersedia sampai 540p, opsi 720p dan 1080p tampil nonaktif dengan keterangan "Tidak tersedia untuk video ini".

---

## 5. Architecture

### Pola Arsitektur

Aplikasi ini **fullstack tanpa database**. Next.js App Router (versi terbaru) menjalankan UI dan proxy unduhan di server. Sumber kebenaran data adalah **riwayat unduhan di `localStorage` browser**. Server tidak menyimpan data pengguna. Server hanya menerima tautan TikTok, meminta metadata video ke penyedia pihak ketiga, lalu menyalurkan file video ke browser. Tidak ada akun dan tidak ada login.

Alur utama (momen sukses pertama): pengguna menempel tautan, menekan **Unduh**, lalu file `.mp4` tersimpan di perangkat.

1. Pengguna menempel tautan di kolom input. Contoh: `https://vt.tiktok.com/ZSabc123/`.
2. Klien memvalidasi bentuk URL dengan fungsi murni.
3. Klien memanggil `GET /api/resolve?url=...` untuk mendapat judul, thumbnail, durasi, dan daftar kualitas.
4. Pengguna memilih format (MP4 video atau MP3 audio) dan kualitas (HD 1080p, SD 720p, 540p).
5. Browser membuka `GET /api/download?...`. Server menyalurkan stream dengan header `Content-Disposition: attachment`.
6. Klien menulis satu entri ke riwayat `localStorage`.

Pemisahan tegas: aplikasi ini memakai **HTTP Route Handlers** untuk resolve dan download. Alasannya, unduhan file berupa stream dan harus bisa dipicu lewat navigasi browser biasa. **Server Action tidak dipakai** di v1, jadi tidak ada `'use server'` dan tidak ada `actions.ts`.

### Struktur Folder

```
src/
  app/
    layout.tsx                 # Shell halaman, font, metadata (lang="id")
    page.tsx                   # Halaman tunggal (Server Component, merender DownloaderForm)
    globals.css                # @import "tailwindcss"; tema lewat @theme (Tailwind v4, tanpa tailwind.config.js)
    api/
      resolve/route.ts         # GET: ambil metadata dan pilihan kualitas
      download/route.ts        # GET: stream file ke browser
  components/
    DownloaderForm.tsx         # 'use client'. Input tautan, tombol Tempel dan Unduh
    QualityPicker.tsx          # 'use client'. Pilihan format dan kualitas
    VideoPreviewCard.tsx       # Thumbnail, judul, durasi, ukuran perkiraan
    HistoryList.tsx            # 'use client'. Riwayat dari localStorage
    ErrorBanner.tsx            # Pesan galat berbahasa Indonesia
  lib/
    tiktok-url.ts              # Fungsi murni: validasi, normalisasi, ekstrak ID video
    provider.ts                # Adapter ke penyedia metadata (server only)
    format.ts                  # formatDurasi, formatUkuran, formatTanggalWIB
    filename.ts                # Fungsi murni: buat nama file aman
    history-store.ts           # Baca/tulis localStorage dengan versi skema
    rate-limit.ts              # Pembatas permintaan per IP (memori proses)
  types/
    video.ts                   # Tipe TypeScript bersama
```

### Tanggung Jawab Komponen

| Bagian | Tanggung jawab |
| :--- | :--- |
| `DownloaderForm` | Mengelola state `idle`, `resolving`, `ready`, `downloading`, `error`. Tombol **Tempel** membaca clipboard. |
| `QualityPicker` | Menampilkan pilihan format dan kualitas dari hasil resolve. Default: MP4 kualitas tertinggi. |
| `tiktok-url.ts` | Menerima `vm.tiktok.com`, `vt.tiktok.com`, `www.tiktok.com/@user/video/ID`, dan `m.tiktok.com`. Menolak domain lain (cegah SSRF). |
| `provider.ts` | Satu-satunya tempat yang tahu cara menghubungi penyedia. Bisa diganti tanpa mengubah UI. |
| `history-store.ts` | Maksimal 50 entri, entri terbaru di depan, parse aman bila data rusak. |

### Daftar Endpoint HTTP API Route Handlers

| Method | Path | File | Parameter | Respons |
| :--- | :--- | :--- | :--- | :--- |
| GET | `/api/resolve` | `src/app/api/resolve/route.ts` | `url` (wajib) | `200` JSON `{ videoId, title, author, durationSec, thumbnailUrl, options: [{ id, format, quality, sizeBytes }] }` |
| GET | `/api/download` | `src/app/api/download/route.ts` | `url`, `optionId` (wajib), `title` (opsional) | `200` stream `video/mp4` atau `audio/mpeg` dengan `Content-Disposition: attachment` |

Kode galat bersama (JSON `{ error: { code, message } }`):

| Status | `code` | Pesan untuk pengguna |
| :--- | :--- | :--- |
| 400 | `INVALID_URL` | Tautan bukan tautan TikTok yang valid. |
| 404 | `VIDEO_NOT_FOUND` | Video tidak ditemukan atau sudah dihapus. |
| 403 | `VIDEO_PRIVATE` | Video ini privat, tidak bisa diunduh. |
| 429 | `RATE_LIMITED` | Terlalu banyak permintaan. Coba lagi dalam 1 menit. |
| 502 | `PROVIDER_FAILED` | Layanan sumber sedang bermasalah. Coba lagi sebentar. |

Route Handler memakai `export const runtime = 'nodejs'` dan `export const dynamic = 'force-dynamic'`.

---

## 6. Database Schema

Aplikasi **tidak memakai database server** (tanpa SQLite, PostgreSQL, atau Prisma). Penyimpanan utama adalah `localStorage` browser. Model di bawah adalah bentuk data yang disimpan klien atau dikembalikan API, bukan tabel SQL.

### Riwayat Unduhan (`tiktokdl:history:v1`)

Nilai berupa JSON array berisi objek `HistoryEntry`, maksimal 50 entri.

| Field | Tipe | Kegunaan |
| :--- | :--- | :--- |
| `id` | `string` (UUID dari `crypto.randomUUID()`) | Identitas unik entri riwayat. |
| `videoId` | `string` | ID video TikTok, contoh `7312345678901234567`. Dipakai untuk cegah entri ganda. |
| `sourceUrl` | `string` | Tautan asli yang ditempel pengguna, contoh `https://vt.tiktok.com/ZSabc123/`. |
| `title` | `string` | Judul video, contoh `Resep Nasi Goreng Kampung`. |
| `author` | `string` | Nama akun pembuat, contoh `@dapurbundaratna`. |
| `thumbnailUrl` | `string` | Gambar pratinjau di daftar riwayat. |
| `format` | `'mp4' \| 'mp3'` | Format yang diunduh. |
| `quality` | `string` | Contoh `1080p`, `720p`, `540p`, atau `128kbps` untuk MP3. |
| `sizeBytes` | `number \| null` | Ukuran file. `null` jika tidak diketahui. |
| `fileName` | `string` | Nama file yang diberikan ke browser. |
| `downloadedAt` | `string` (ISO 8601 UTC) | Waktu unduh. Ditampilkan dalam WIB. |

### Preferensi Pengguna (`tiktokdl:prefs:v1`)

| Field | Tipe | Kegunaan |
| :--- | :--- | :--- |
| `defaultFormat` | `'mp4' \| 'mp3'` | Format yang dipilih otomatis pada kunjungan berikutnya. Default `mp4`. |
| `defaultQuality` | `'highest' \| '720p' \| '540p'` | Kualitas awal. Default `highest`. |
| `autoPasteFromClipboard` | `boolean` | Jika `true`, tombol Tempel dicoba saat halaman dibuka. Default `false`. |

### Hasil Resolve (`ResolveResult`, respons API, tidak disimpan)

| Field | Tipe | Kegunaan |
| :--- | :--- | :--- |
| `videoId` | `string` | ID video hasil normalisasi tautan. |
| `title` | `string` | Judul untuk kartu pratinjau. |
| `author` | `string` | Nama akun pembuat. |
| `durationSec` | `number` | Durasi detik, ditampilkan sebagai `01:23`. |
| `thumbnailUrl` | `string` | Gambar pratinjau. |
| `options` | `DownloadOption[]` | Daftar pilihan unduhan. |

### Pilihan Unduhan (`DownloadOption`)

| Field | Tipe | Kegunaan |
| :--- | :--- | :--- |
| `id` | `string` | Penanda opsi, contoh `mp4-1080`, `mp4-720`, `mp3-128`. |
| `format` | `'mp4' \| 'mp3'` | Jenis berkas. |
| `quality` | `string` | Label kualitas untuk pengguna. |
| `sizeBytes` | `number \| null` | Perkiraan ukuran, ditampilkan sebagai `4,2 MB`. |
| `directUrl` | `string` | Tautan sumber tanpa watermark. **Hanya dipakai di server**, tidak dikirim ke klien. |

### Aturan Bisnis & Edge Cases

- **Validasi tautan:** hanya host `tiktok.com`, `www.tiktok.com`, `m.tiktok.com`, `vm.tiktok.com`, `vt.tiktok.com`. Spasi dan baris baru di awal atau akhir dipotong otomatis. Tautan dengan parameter pelacak (`?_r=1&u_code=...`) dinormalisasi. Domain lain ditolak `INVALID_URL`. Server tidak boleh mengikuti redirect ke host di luar daftar ini (cegah SSRF).
- **Cegah duplikasi riwayat:** kunci unik adalah `videoId` + `format` + `quality`. Jika kombinasi sudah ada, entri lama dipindah ke atas dan `downloadedAt` diperbarui, bukan ditambah.
- **Batas riwayat:** jika melebihi 50 entri, entri paling lama dibuang.
- **Tanpa watermark:** hanya opsi dari sumber tanpa watermark yang masuk `options`. Jika penyedia hanya memberi versi berwatermark, kembalikan `PROVIDER_FAILED`, jangan tampilkan versi berwatermark.
- **Slideshow foto:** jika tautan berupa slideshow tanpa video, tampilkan opsi MP3 saja dan keterangan "Postingan ini berupa foto, hanya audio yang bisa diunduh".
- **Video privat atau dihapus:** tampilkan pesan `VIDEO_PRIVATE` atau `VIDEO_NOT_FOUND`. Tombol Unduh tidak ditampilkan.
- **Nama file:** format `tiktok_{author}_{videoId}.mp4`, contoh `tiktok_dapurbundaratna_7312345678901234567.mp4`. Karakter selain huruf, angka, `_`, dan `-` diganti `_`. Panjang maksimal 100 karakter.
- **Timezone:** `downloadedAt` disimpan UTC. Tampilan memakai `Asia/Jakarta`, contoh `25 Des 2026, 11.45 WIB`.
- **Format angka:** ukuran memakai koma desimal gaya Indonesia: `4,2 MB`, `850 KB`. Durasi `00:45`.
- **Pembatasan laju:** maksimal 10 permintaan `/api/resolve` per IP per menit. Lebih dari itu dijawab `429 RATE_LIMITED`.
- **Batas ukuran:** `/api/download` menolak file di atas 200 MB dengan `PROVIDER_FAILED`. Waktu tunggu ke penyedia 15 detik untuk resolve dan 60 detik untuk download.
- **Galat jaringan di klien:** jika unduhan gagal di tengah jalan, tampilkan "Unduhan terputus. Tekan Unduh untuk mencoba lagi." dan jangan tulis ke riwayat.
- **localStorage rusak atau penuh:** `JSON.parse` dibungkus `try/catch`. Jika gagal, riwayat dianggap kosong dan aplikasi tetap bisa dipakai. Jika `QuotaExceededError`, buang 10 entri terlama lalu coba lagi.
- **Mode privat browser:** jika `localStorage` tidak tersedia, riwayat hanya di memori dan unduhan tetap berjalan.
- **Hak cipta:** footer menampilkan "Unduh hanya untuk keperluan pribadi. Hormati hak cipta pembuat konten."
- **Skenario konkret:** Rina (pengguna umum di Surabaya) menyalin tautan `https://vt.tiktok.com/ZSabc123/` dari TikTok, membuka aplikasi, menekan **Tempel**, melihat kartu "Resep Nasi Goreng Kampung, 00:45", memilih MP4 1080p (`4,2 MB`), menekan **Unduh**, dan file `tiktok_dapurbundaratna_7312345678901234567.mp4` tersimpan.

---

## 7. Tech Stack

| Lapisan | Teknologi | Alasan |
| :--- | :--- | :--- |
| Framework | Next.js terbaru (App Router) + React + TypeScript | Satu proyek untuk UI dan Route Handlers. Tidak perlu server terpisah. |
| Gaya | Tailwind CSS v4 (`@import "tailwindcss"` di `globals.css`, tema lewat `@theme`) | Sesuai konvensi modern, tanpa `tailwind.config.js`. Cepat membangun UI mobile first. |
| Backend | Route Handlers `src/app/api/resolve/route.ts` dan `src/app/api/download/route.ts` | Unduhan berupa stream HTTP yang harus bisa dipicu navigasi browser. Server Action tidak cocok. |
| Persistensi | `localStorage` browser (riwayat dan preferensi) | Satu sumber kebenaran. Tanpa akun, tanpa database, sesuai pengguna umum yang hanya ingin unduh cepat. |
| Validasi | Zod | Memvalidasi parameter query dan respons penyedia. Menjaga tipe tetap aman. |
| Sumber video | Adapter `provider.ts` ke penyedia metadata TikTok pihak ketiga (kunci lewat variabel lingkungan `TIKTOK_PROVIDER_URL` dan `TIKTOK_PROVIDER_KEY`) | Terisolasi sehingga mudah diganti jika penyedia berubah. |
| Pembatas laju | Map di memori proses (`rate-limit.ts`) | Cukup untuk v1. Ganti ke penyimpanan bersama hanya jika skala naik. |
| Ikon | `lucide-react` | Ringan, tree-shakeable. |
| Pengujian | Vitest | Menguji fungsi murni (`tiktok-url`, `filename`, `format`, `history-store`). |
| Deploy | Vercel atau Node.js server (`next start`) | Route Handlers memakai runtime Node.js. |

### Catatan Implementasi

- **Fungsi murni wajib diuji:** `parseTikTokUrl(input: string): { videoId: string | null; normalizedUrl: string } | null`, `buildFileName(author, videoId, format)`, `formatUkuran(bytes)`, `formatDurasi(sec)`, `formatTanggalWIB(iso)`. Gunakan `Intl.DateTimeFormat('id-ID', { timeZone: 'Asia/Jakarta' })` dan `Intl.NumberFormat('id-ID')`.
- **Kasus uji `parseTikTokUrl`:** `https://vt.tiktok.com/ZSabc123/` (valid, perlu resolve redirect), `https://www.tiktok.com/@dapurbundaratna/video/7312345678901234567?_r=1` (valid, ID diambil langsung), `https://youtube.com/watch?v=abc` (ditolak), teks kosong (ditolak).
- **Tautan pendek:** `vm.` dan `vt.` di-resolve di server dengan `fetch(url, { redirect: 'manual' })`, maksimal 3 lompatan, dan setiap tujuan dicek terhadap daftar host yang diizinkan.
- **Streaming:** `/api/download` meneruskan `response.body` dari penyedia ke `new Response(stream, { headers })` tanpa menyimpan di disk. Set `Content-Type`, `Content-Length` bila ada, dan `Content-Disposition: attachment; filename="..."`. Nama file non-ASCII memakai `filename*=UTF-8''...`.
- **Tombol Unduh di klien:** gunakan tautan `<a href="/api/download?..." download>` atau `window.location.assign`, bukan `fetch` lalu Blob, agar file besar tidak memenuhi memori ponsel. Riwayat ditulis saat tombol ditekan setelah resolve sukses.
- **`directUrl` tidak bocor:** server menyimpan pemetaan `optionId` ke `directUrl` dengan memanggil ulang `provider.resolve(url)` di `/api/download`, sehingga klien tidak pernah menerima tautan sumber.
- **Tempel dari clipboard:** `navigator.clipboard.readText()` dibungkus `try/catch`. Jika izin ditolak, fokuskan input dan tampilkan petunjuk "Tekan tahan lalu pilih Tempel".
- **Versi penyimpanan:** kunci `tiktokdl:history:v1`. Jika skema berubah, buat `v2` dan migrasikan di `history-store.ts`.
- **Aksesibilitas dan mobile:** tombol Unduh minimal 48 px tinggi, `aria-live="polite"` untuk pesan status dan galat, teks antarmuka seluruhnya berbahasa Indonesia.
- **Variabel lingkungan:** `.env.example` berisi `TIKTOK_PROVIDER_URL`, `TIKTOK_PROVIDER_KEY`, `MAX_DOWNLOAD_MB=200`, `RATE_LIMIT_PER_MINUTE=10`.
