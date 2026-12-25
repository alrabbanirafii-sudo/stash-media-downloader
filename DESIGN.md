# UX & UI Brief: TikTok Downloader Tanpa Watermark

## 1. Karakter Produk, Audiens & Nuansa Visual (Non-Preskriptif)

**Pengguna utama:** Pengguna umum Indonesia, bukan pengguna teknis. Contohnya Dimas yang ingin mengirim video resep ke grup keluarga, atau pekerja kantor yang butuh klip untuk bahan presentasi. Mereka sudah lelah dengan situs pengunduh yang penuh iklan dan tombol unduh palsu.

**Konteks pemakaian:**
- Utama: HP (Chrome Android), satu tangan, sering dibuka sesudah menyalin link dari aplikasi TikTok. Desain mulai dari lebar 360 px.
- Sekunder: desktop. Tata letak tetap fokus dan tidak melebar menjadi dashboard.

**Suasana yang ingin dirasakan:**
- Cepat, bersih, dan jujur. Pengguna merasa "ini alat, bukan jebakan".
- Tenang dan tepercaya: tanpa login, tanpa pop-up, tanpa pelacak.
- Ringan dipakai, seperti utilitas bawaan perangkat, bukan situs hiburan.
- Karakter visual mengikuti domain alat unduh utilitas. Keputusan gaya diserahkan ke coding agent.

**Hal yang harus dihindari:**
- Dashboard generik penuh kartu berat.
- Gradasi pelangi generik dan dekorasi tanpa fungsi.
- Teks placeholder Lorem Ipsum. Gunakan data contoh nyata seperti `@dapurbunda`, `ZSabc123`, 8,4 MB.
- Tombol unduh palsu, banner iklan, atau elemen yang menyerupai iklan.
- Pesan galat berupa halaman kosong atau kode teknis mentah.
- Navigasi rumit. Prinsipnya satu layar, satu tugas.

## 2. Inventaris Layar & Hierarki Informasi

### Layar A: Beranda (Unduh)
**Tujuan:** dari tempel link sampai unduhan dimulai maksimal 3 ketukan.

**Urutan informasi dari atas:**
1. Nama produk dan satu kalimat nilai: tanpa watermark, tanpa login.
2. Kolom link (otomatis fokus saat halaman dibuka) dengan tombol "Tempel dari Clipboard".
3. Pratinjau video setelah link valid.
4. Pilihan format dan kualitas.
5. Tombol "Unduh".
6. Akses ke riwayat (tautan ringan, bukan navigasi utama).

**Aksi primer:** "Unduh". **Aksi sekunder:** "Tempel dari Clipboard", "Batalkan", "Hapus link / mulai ulang", "Lihat riwayat".

**Komponen wajib:**
- **Input link:** label jelas, contoh format link sebagai petunjuk, validasi saat tempel atau saat kolom ditinggalkan, pesan galat inline.
- **Kartu pratinjau:** thumbnail, judul (dipotong rapi bila panjang), nama kreator, durasi (misal 00:45).
- **Pemilih format:** MP4 atau MP3 (kontrol segmen dengan dua pilihan).
- **Pemilih kualitas (hanya MP4):** 360p, 540p, 720p, 1080p. Opsi yang tidak tersedia tetap tampil nonaktif beserta alasannya (misal "Tidak tersedia dari sumber video ini").
- **Ringkasan pilihan:** menampilkan resolusi dan perkiraan ukuran sebelum Unduh, misal "MP4 720p, 8,4 MB". Ini wajib terlihat dekat tombol Unduh.
- **Tombol Unduh:** terjangkau ibu jari, di area bawah alur pada HP.
- **Panel progres:** indikator progres, ukuran terunduh, dan tombol "Batalkan".

**Interaksi kunci:**
- Fokus otomatis di kolom link saat halaman dibuka.
- "Tempel dari Clipboard" membaca clipboard lalu langsung memvalidasi dan mengambil pratinjau.
- Preferensi format dan kualitas terakhir terpilih otomatis untuk unduhan berikutnya.
- Jika kualitas pilihan tersimpan tidak tersedia, pilih kualitas terdekat yang tersedia dan beri tahu pengguna.
- Pratinjau ditargetkan muncul kurang dari 4 detik di 4G, tampilkan kerangka (skeleton) agar terasa cepat.
- Nama file hasil: `tiktok_{kodeVideo}_{kualitas}.{ekstensi}`, tampilkan nama file ini di pesan sukses.

### Layar B: Riwayat Unduhan
**Tujuan:** melihat 20 unduhan terakhir dan mengunduh ulang tanpa menempel link lagi.

**Data terpenting per item:** judul, kualitas (atau "MP3"), tanggal lokal (misal "26 Des 2026, 08.15 WIB"), ukuran (misal 8,4 MB), status (selesai, gagal, dibatalkan).

**Aksi primer:** "Unduh ulang" per item. **Aksi sekunder:** "Hapus" per item, "Hapus semua riwayat".

**Komponen wajib:**
- Daftar item dengan thumbnail kecil, judul, metadata.
- Penanda status yang tidak hanya mengandalkan warna (sertakan teks).
- Konfirmasi sebelum "Hapus semua" (dialog atau sheet).
- Kembali ke Beranda dengan jelas.
- Catatan privasi singkat: riwayat hanya tersimpan di perangkat ini.

**Interaksi kunci:**
- Hapus satu item dengan opsi "Urungkan" singkat, atau konfirmasi ringan.
- Item berstatus gagal atau dibatalkan menawarkan "Coba lagi".
- Item hanya berstatus "selesai" bila seluruh byte diterima.

### Layar C: Pesan Sistem (lapisan, bukan halaman terpisah)
Galat link, galat video tidak tersedia, batas laju, dan kegagalan jaringan tampil inline di Beranda (bukan halaman kosong). Detail ada di state matrix.

## 3. State Matrix & Micro-copy Bahasa Indonesia

### Beranda

| State | Kondisi | Contoh copy |
| :--- | :--- | :--- |
| Empty (awal) | Belum ada link | Judul: "Unduh video TikTok tanpa watermark". Placeholder: "Tempel link TikTok di sini". Tombol: "Tempel dari Clipboard". Bantuan: "Contoh: vt.tiktok.com/ZSabc123/" |
| Empty (clipboard) | Clipboard kosong atau bukan link | "Clipboard belum berisi link TikTok. Salin link dari aplikasi TikTok, lalu coba lagi." |
| Izin clipboard ditolak | Browser menolak akses | "Browser tidak mengizinkan akses clipboard. Tempel link secara manual di kolom ini." |
| Loading (pratinjau) | Mengambil metadata | Skeleton kartu, label "Mengambil info video..." (status dapat dibaca pembaca layar) |
| Loading (unduh) | Unduhan berjalan | "Mengunduh... 4,2 dari 8,4 MB" + tombol "Batalkan" |
| Error (bukan link TikTok) | Validasi gagal | "Ini bukan link TikTok. Salin link dari tombol Bagikan di aplikasi TikTok." |
| Error (link pendek kedaluwarsa) | vt/vm tidak terselesaikan | "Link pendek ini sudah kedaluwarsa atau tidak ditemukan. Buka videonya di TikTok, lalu salin link baru." |
| Error (video privat) | Tidak bisa diakses | "Video ini privat, jadi tidak bisa diunduh." |
| Error (video dihapus) | Tidak ada lagi | "Video ini sudah dihapus oleh pembuatnya." |
| Error (dibatasi wilayah) | Geo-restriction | "Video ini dibatasi di wilayah tertentu dan tidak bisa diunduh." |
| Error (batas laju) | Terlalu banyak permintaan | "Terlalu banyak permintaan. Tunggu sekitar 1 menit, lalu coba lagi." |
| Error (jaringan/server) | Gagal umum | "Koneksi terputus atau layanan sedang sibuk. Coba lagi." Tombol: "Coba lagi" |
| Opsi nonaktif | Kualitas tidak tersedia | "1080p, tidak tersedia dari sumber video ini" |
| Success (pratinjau) | Metadata siap | Kartu pratinjau + ringkasan "MP4 720p, 8,4 MB" |
| Success (unduh) | Seluruh byte diterima | "Selesai. File tersimpan sebagai tiktok_ZSabc123_720p.mp4." Aksi: "Unduh video lain" |
| Dibatalkan | Pengguna batal | "Unduhan dibatalkan." Aksi: "Unduh lagi" |

### Riwayat

| State | Contoh copy |
| :--- | :--- |
| Empty | "Belum ada unduhan. Video yang kamu unduh akan muncul di sini." Aksi: "Mulai unduh" |
| Loading | Skeleton daftar, "Memuat riwayat..." |
| Error (IndexedDB tidak tersedia) | "Riwayat tidak bisa dibuka di browser ini. Unduhan tetap bisa dipakai seperti biasa." |
| Success (hapus satu) | "Item dihapus dari riwayat." Aksi: "Urungkan" |
| Konfirmasi hapus semua | Judul: "Hapus seluruh riwayat?" Isi: "Semua catatan unduhan di perangkat ini akan dihapus. File yang sudah tersimpan tidak ikut terhapus." Tombol: "Hapus semua" dan "Batal" |
| Success (hapus semua) | "Riwayat sudah dibersihkan." |
| Error (unduh ulang gagal) | "Link video ini sudah tidak bisa diakses. Coba tempel link baru." |

**Aturan copy:** nada ramah dan lugas, kalimat pendek, sebut penyebab dan langkah berikutnya, tanpa jargon teknis atau kode galat mentah. Tanggal format lokal ("26 Des 2026, 08.15 WIB"), ukuran memakai koma desimal ("8,4 MB").

## 4. Aturan Usability & Aksesibilitas

- **Mobile-first:** mulai dari 360 px, tidak boleh ada horizontal overflow di 375 px (uji juga 360 px). Judul panjang dan URL panjang harus dipotong atau dibungkus.
- **Touch target:** minimal 44 px untuk semua kontrol interaktif (tidak kurang dari 40 px dalam kondisi apa pun), dengan jarak antar target yang cukup.
- **Jangkauan satu tangan:** kolom link, "Tempel dari Clipboard", dan "Unduh" mudah dijangkau ibu jari.
- **Kontras:** teks dan elemen penting minimal WCAG AA (4,5:1 teks biasa, 3:1 teks besar dan komponen UI).
- **Fokus keyboard:** indikator fokus jelas dan terlihat pada semua elemen interaktif, urutan Tab logis, aksi utama bisa dijalankan dengan Enter.
- **Tidak mengandalkan warna saja:** status (selesai, gagal, dibatalkan) dan galat harus disertai teks atau ikon bermakna.
- **Pembaca layar:** label pada input dan tombol ikon, pesan galat dan progres diumumkan lewat live region, opsi nonaktif menjelaskan alasannya secara teks.
- **Progres:** gunakan elemen progres dengan nilai yang dapat dibaca, tombol "Batalkan" selalu terlihat saat unduhan berjalan.
- **Gerak:** hormati `prefers-reduced-motion`. Animasi hanya untuk umpan balik fungsional.
- **Performa:** halaman pertama kurang dari 2 detik, bundle JS halaman utama di bawah 150 KB gzip, hindari pustaka berat.
- **Privasi yang terlihat:** tanpa login, tanpa pelacak pihak ketiga, tanpa iklan atau pop-up. Sampaikan dengan satu catatan singkat yang jujur.
- **Bahasa:** seluruh antarmuka dan galat berbahasa Indonesia, atribut `lang="id"`.
- **Perilaku data:** simpan riwayat maksimal 20 item, preferensi format dan kualitas diingat, tidak ada data tersimpan di server.

## 5. Delegasi Sistem Visual ke Coding Agent

> **Instruksi tegas:** Palet warna, tipografi, spacing, border-radius, shadow/elevasi, dan gaya komponen **sengaja TIDAK di-hardcode** di dokumen ini. Tidak ada kode HEX, nama font, ukuran piksel spacing, atau nilai radius yang dikunci.

Sebelum menulis UI, coding agent wajib:
1. Memakai skill desain terbaik yang terpasang di workspace (misal antislop, impeccable, ui-ux-pro-max, atau sejenisnya) untuk merancang **Design System orisinal** yang cocok dengan karakter produk: utilitas cepat, bersih, jujur, tepercaya.
2. Menetapkan token (palet, tipografi, skala spacing, radius, elevasi, gaya komponen) sebagai variabel tema Tailwind CSS v4 lewat CSS (`@theme`), tanpa `tailwind.config.js`.
3. Mendokumentasikan keputusan desain singkat (alasan dan token) sebelum implementasi layar.
4. Menjaga semua aturan usability pada bagian 4 tetap terpenuhi, termasuk kontras AA yang diverifikasi.
5. Menghindari tampilan generik: bukan dashboard penuh kartu, bukan gradasi pelangi, bukan tampilan template bawaan.

## Catatan Teknis Pendukung (dari PRD)
- Next.js App Router, Tailwind CSS v4, Server Action `getVideoInfo` di `actions.ts` untuk metadata.
- Penyaluran file lewat Route Handler `GET /api/download` di `src/app/api/download/route.ts` dengan header `Content-Disposition`.
- IndexedDB: object store `downloads` (id, sourceUrl, videoCode, title, creatorName, thumbnailUrl, format, quality, fileSizeBytes, status, createdAt) dan `preferences` (defaultFormat, defaultQuality).
- Link yang diterima: `www.tiktok.com/@akun/video/ID`, `vt.tiktok.com/KODE/`, `vm.tiktok.com/KODE/`, `www.tiktok.com/t/KODE/`.
- Batas laju per IP (misal 20 permintaan per menit) dengan pesan ramah.