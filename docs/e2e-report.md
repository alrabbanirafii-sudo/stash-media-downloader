# Laporan Uji End-to-End (T-12)

Tanggal uji: 25 Desember 2026
Cabang: `dev`
Server uji lokal: `http://localhost:3005` (`next start` dengan `TIKTOK_PROVIDER_MODE=mock`)

## 1. Perbaikan yang Ditemukan & Diterapkan Saat E2E

1. **Header `X-Content-Length` untuk integritas byte streaming (`src/app/api/download/route.ts` & `src/hooks/useDownload.ts`):**
   Next.js mengirim respons streaming `ReadableStream` dengan `Transfer-Encoding: chunked` sehingga `Content-Length` tidak diteruskan ke klien. Header `X-Content-Length` kini ditambahkan ketika ukuran byte diketahui, dan `useDownload.ts` membaca `content-length` atau `x-content-length` agar progres dan pemeriksaan integritas byte tetap akurat tanpa buffering penuh di server.
2. **Peringatan fallback kualitas saat berpindah dari MP3 ke MP4 (`src/components/DownloaderApp.tsx`):**
   Ketika pengguna memeriksa video 540p-only saat tab `MP3 Audio` aktif lalu berpindah ke `MP4 Video`, peringatan fallback `720p -> 540p` sebelumnya ikut terhapus. Kini `handleFormatChange` menghitung ulang peringatan fallback via `pickInitialQuality` saat kembali ke `mp4`.

## 2. Uji Endpoint HTTP (`13/13 LULUS`)

| Skenario | Hasil | Bukti Aktual |
| :--- | :--- | :--- |
| `GET /` | LULUS | HTTP 200, `<html lang="id">` |
| `GET /cara-pakai` | LULUS | HTTP 200 |
| `GET /manifest.webmanifest` | LULUS | HTTP 200, JSON valid dengan 2 ikon (192 & 512 px) |
| `GET /api/download` MP4 720p (`ZSabc123`) | LULUS | HTTP 200, `524288/524288` byte, `tiktok_ZSabc123_720p.mp4` |
| `GET /api/download` MP3 (`ZSabc123`) | LULUS | HTTP 200, `262144/262144` byte, `tiktok_ZSabc123_audio.mp3` |
| Link non-TikTok (`instagram.com`) | LULUS | HTTP 400, pesan Indonesia tanpa em dash |
| Video privat (`ZSprivat`) | LULUS | HTTP 403, `"Video ini privat sehingga tidak bisa diunduh."` |
| Video dihapus (`ZShapus`) | LULUS | HTTP 404, `"Video tidak ditemukan, mungkin sudah dihapus."` |
| Dibatasi wilayah (`ZSwilayah`) | LULUS | HTTP 403, `"Video ini dibatasi di wilayahmu."` |
| Jaringan terputus (`ZSjaringan`) | LULUS | HTTP 504, `"Koneksi terputus, coba lagi."` |
| Batas laju permintaan ke-21 (`X-Forwarded-For` terpisah) | LULUS | 20x HTTP 200, ke-21 HTTP 429, `Retry-After: 56`, `"Terlalu banyak permintaan, coba lagi dalam 30 detik"` |
| Pembatalan stream (`AbortController`) | LULUS | Stream berhenti bersih setelah chunk pertama |
| Ikon PWA 192 & 512 px | LULUS | HTTP 200 untuk kedua file PNG |

## 3. Uji Interaksi Browser (`360x800` & `1280x800`)

Hasil verifikasi langsung pada browser subagent (`0` galat konsol sepanjang sesi):

- Viewport mobile `360x800`: tidak ada overflow horizontal (`scrollWidth <= 360`), `#tiktok-url` otomatis fokus saat halaman dibuka, riwayat kosong menampilkan `"Belum ada unduhan"`.
- Validasi link non-TikTok (`https://www.instagram.com/reel/xyz`): tampil galat inline `"Ini bukan link TikTok. Salin link dari tombol Bagikan di TikTok."`.
- Skenario Dimas (`https://vt.tiktok.com/ZSabc123/` MP4 720p): pratinjau menampilkan `@dapurbunda`, `00:45`, `8,4 MB`, klik Unduh menghasilkan `"Tersimpan: tiktok_ZSabc123_720p.mp4"`, masuk ke `HistoryList` dengan status `"Selesai"` dan tanggal relatif `"Hari ini, ..."`.
- Alur MP3: memilih `MP3 Audio` lalu Unduh menghasilkan `"Tersimpan: tiktok_ZSabc123_audio.mp3"`.
- Video 540p-only (`ZS540only`): opsi `720p` dan `1080p` nonaktif dengan keterangan `"Tidak tersedia untuk video ini"`, `540p` terpilih otomatis beserta peringatan fallback.
- Jalur galat UI (`ZSprivat`, `ZShapus`, `ZSjaringan`): seluruh pesan Indonesia spesifik tampil beserta tombol `"Coba lagi"` pada `ZSjaringan`.
- Aksi riwayat:
  - `Unduh ulang` pada `MP4 720p` menghasilkan nama duplikat `"Tersimpan: tiktok_ZSabc123_720p (2).mp4"`.
  - `Salin link` menampilkan `"Link disalin."`.
  - Hapus satu item membuka dialog `<dialog>` `"Hapus dari riwayat?"`, `Escape` menutup dialog tanpa menghapus, konfirmasi `Hapus` mengurangi jumlah item dari 3 menjadi 2.
  - `Hapus Semua Riwayat` membuka dialog `"Hapus seluruh riwayat?"`, konfirmasi mengosongkan daftar ke `"Belum ada unduhan"`.
- Navigasi & desktop: `/cara-pakai` menampilkan 3 langkah (`01`, `02`, `03`) dan `<details>` FAQ bisa dibuka; kembali ke `/` bersih; viewport `1280x800` tanpa overflow horizontal dengan kolom terpusat rapi.
- Catatan minor non-blokir: log jaringan browser menampilkan `net::ERR_ABORTED` saat unduhan blob sementara selesai dan satu `POST` internal RSC; tidak ada galat konsol maupun kegagalan fungsional.

## 4. Pemeriksaan Akhir

- `npm run lint`: LULUS (0 error, 0 warning)
- `npx tsc --noEmit`: LULUS (0 error)
- `npm test`: LULUS (3 berkas, 12/12 uji)
- `npm run build`: LULUS (Turbopack)
- Konsistensi pesan galat: terpusat di `src/lib/errors.ts`, 100% bahasa Indonesia, 0 em dash.
