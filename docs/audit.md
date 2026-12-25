# Audit Performa, Privasi, dan Aksesibilitas (T-11)

Tanggal audit: 25 Desember 2026
Cabang: `dev`
Stack: Next.js 16.5.3 (App Router, Turbopack), React 19.3.1, Tailwind CSS v4, Vitest 5.1.2

## 1. Audit Bundle JavaScript Halaman Utama (`/`)

Pengukuran dilakukan langsung terhadap berkas hasil `npm run build` pada `.next/server/app/index.html` menggunakan kompresi `GzipStream` (level `Optimal`).

| Kategori Script | Jumlah Chunk | Ukuran Gzip | Status |
| :--- | :--- | :--- | :--- |
| Script browser modern (`noModule=False`) | 8 chunk | **148,74 KB gzip** | LULUS (< 150 KB gzip) |
| Polyfill browser lama (`noModule=True`) | 1 chunk | 38,55 KB gzip | Dilewati browser modern |

Catatan optimasi:
- `HistoryList` dimuat secara malas memakai `next/dynamic` (`ssr: false`) agar tidak membebani render awal halaman utama.
- Ikon memakai SVG inline minimal (`src/components/Icons.tsx`) tanpa dependensi pustaka ikon eksternal.
- Percobaan `next/dynamic` pada `PreviewCard` tanpa memisahkan `PreviewCardSkeleton` tidak menurunkan ukuran karena `PreviewCardSkeleton` berada pada berkas yang sama dan justru menambah overhead loader; impor eager dipertahankan agar lebih sederhana dan lebih kecil (148,74 KB vs 149,50 KB).

## 2. Metrik Waktu Muat 4G dan Pratinjau

- Waktu muat halaman pertama (< 2 detik pada 4G): **Belum diukur di jaringan 4G nyata** (perlu pengujian perangkat/throttling Lighthouse pada server produksi).
- Waktu muncul pratinjau (< 4 detik pada 4G): **Belum diukur di jaringan 4G nyata** karena bergantung pada latensi penyedia pihak ketiga (`www.tikwm.com`).

Tidak ada skor Lighthouse atau angka Web Vitals yang diklaim tanpa pengukuran nyata.

## 3. Audit Privasi dan Bahasa

- Pelacak dan skrip pihak ketiga: **0** (hasil pencarian `<script`, `googletagmanager`, `analytics`, `fbevents`, `gtag(` di `src/` nihil).
- Font `Plus Jakarta Sans` dan `IBM Plex Mono` dimuat melalui `next/font/google` (self-hosted saat build, tanpa skrip pemblokir render di `<head>`).
- Penyimpanan server: **0** (tidak ada `fs.`, `writeFile`, database, atau `localStorage`/`sessionStorage`). Seluruh riwayat dan preferensi disimpan lokal di perangkat melalui IndexedDB (`src/lib/db.ts`).
- Log URL pengguna: **0** (tidak ada `console.log`, `console.info`, `console.debug`, atau `console.error` di `src/`).
- Kebocoran `directUrl`: Server Action `getVideoInfo` hanya mengembalikan `VideoInfo` tanpa tautan media sumber.
- Bahasa UI dan galat: 100% bahasa Indonesia (`<html lang="id">`). Karakter em dash di `src/`: **0**.

## 4. Audit Aksesibilitas dan Mobile

- Target sentuh: seluruh tombol, kontrol segmen, tombol ikon, tautan navigasi, dan `<summary>` memakai kelas `min-h-11` (44 px) atau `min-h-12` (48 px untuk tombol utama Unduh).
- Kontras warna (dihitung dengan rumus luminansi WCAG 2.x):
  - Teks utama `#18181B` di `#F7F6F2`: **16,38:1** (LULUS AA)
  - Teks utama `#18181B` di `#FFFFFF`: **17,72:1** (LULUS AA)
  - Teks sekunder `#52525B` di `#F7F6F2`: **7,15:1** (LULUS AA)
  - Teks sekunder `#52525B` di `#FFFFFF`: **7,73:1** (LULUS AA)
  - Tombol utama `#FFFFFF` di `#0F6E6E`: **6,04:1** (LULUS AA)
  - Galat `#B91C1C` di `#FEF2F2`: **5,91:1** (LULUS AA)
  - Sukses `#15623B` di `#ECFDF3`: **7,01:1** (LULUS AA)
  - Peringatan `#92400E` di `#FFFBEB`: **6,84:1** (LULUS AA)
  - Batas kontrol `#858076` di `#F7F6F2`: **3,63:1** (LULUS 3:1 non-text)
  - Batas kontrol `#8E8A80` di `#FFFFFF`: **3,44:1** (LULUS 3:1 non-text)
- Fokus keyboard: `:focus-visible` menggunakan `outline: 2px solid #0F6E6E; outline-offset: 2px;` pada semua kontrol interaktif.
- Semantik & ARIA: `<label>` terhubung ke input, `role="radiogroup"` dan `role="radio"` pada pemilih format/kualitas, `role="progressbar"` dengan `aria-valuenow` pada progres unduhan, `role="alert"` / `role="status"` dengan `aria-live="polite"` untuk pesan galat dan status, serta dialog `<dialog>` native pada konfirmasi hapus yang mendukung `Escape` dan mengembalikan fokus ke pemicu.
- Kursor & gerak: `cursor: pointer` pada semua kontrol aktif, `cursor: not-allowed` pada kontrol nonaktif, dan aturan `@media (prefers-reduced-motion: reduce)` aktif di `src/app/globals.css`.
- Tata letak mobile: container `max-w-lg mx-auto px-4`, `overflow-x: clip`, tanpa pembatasan zoom (`user-scalable=no` tidak digunakan).

## 5. Pengujian Unit (Vitest)

| Berkas Uji | Jumlah Uji | Hasil |
| :--- | :--- | :--- |
| `src/lib/__tests__/tiktok.test.ts` | 4 uji | LULUS |
| `src/lib/__tests__/format.test.ts` | 5 uji | LULUS |
| `src/lib/__tests__/rate-limit.test.ts` | 3 uji | LULUS |
| **Total** | **12 uji** | **12/12 LULUS** |
