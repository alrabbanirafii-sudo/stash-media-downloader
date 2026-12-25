# App Flow & Arsitektur Visual: TikTok Downloader Tanpa Watermark

- Acuan PRD: Versi 1
- Ringkasan: Pengguna menempel link TikTok di satu halaman, Server Action getVideoInfo mengambil metadata, lalu file tanpa watermark disalurkan lewat GET /api/download, dan riwayat serta preferensi disimpan lokal di IndexedDB tanpa database server.

## 1. User Flow & Navigasi Layar

```mermaid
flowchart TD
  Buka["Buka aplikasi (/)"] --> Fokus["Kolom link fokus dan riwayat dimuat"]
  Fokus --> CekRiwayat{"Riwayat ada?"}
  CekRiwayat -->|"Tidak"| Kosong["Tampil: Belum ada unduhan"]
  CekRiwayat -->|"Ya"| ListRiwayat["Tampil daftar 20 unduhan terakhir"]
  Kosong --> Input["Input link TikTok"]
  ListRiwayat --> Input
  Input --> Cara{"Cara input?"}
  Cara -->|"Tempel manual"| Validasi{"Format link valid?"}
  Cara -->|"Tombol Tempel dari Clipboard"| BacaClip{"Izin clipboard diberikan?"}
  BacaClip -->|"Ya"| Validasi
  BacaClip -->|"Tidak"| ErrClip["Pesan: izin clipboard ditolak, tempel manual"]
  ErrClip --> Input
  Validasi -->|"Tidak"| ErrLink["Pesan: bukan link TikTok"]
  ErrLink --> Input
  Validasi -->|"Ya"| Aksi["Panggil Server Action getVideoInfo"]
  Aksi --> Rate{"Batas laju terlampaui?"}
  Rate -->|"Ya"| ErrRate["Pesan: Terlalu banyak permintaan, coba lagi dalam 30 detik"]
  ErrRate --> Input
  Rate -->|"Tidak"| Ambil{"Metadata berhasil diambil?"}
  Ambil -->|"Privat atau dihapus atau dibatasi wilayah"| ErrVideo["Pesan alasan video tidak bisa diunduh"]
  Ambil -->|"Jaringan terputus"| ErrNet["Pesan: jaringan terputus, coba lagi"]
  Ambil -->|"Link pendek kedaluwarsa"| ErrExp["Pesan: link kedaluwarsa"]
  ErrVideo --> Input
  ErrNet --> Input
  ErrExp --> Input
  Ambil -->|"Berhasil"| Preview["Kartu pratinjau: thumbnail, judul, kreator, durasi"]
  Preview --> Pref["Muat preferensi format dan kualitas dari IndexedDB"]
  Pref --> Format{"Pilih format"}
  Format -->|"MP4"| Kualitas["Pilih kualitas 360p, 540p, 720p, 1080p"]
  Format -->|"MP3"| Ukuran["Tampil perkiraan ukuran file"]
  Kualitas --> Tersedia{"Kualitas tersedia?"}
  Tersedia -->|"Tidak"| Nonaktif["Opsi nonaktif beserta alasan"]
  Nonaktif --> Kualitas
  Tersedia -->|"Ya"| Ukuran
  Ukuran --> SimpanPref["Simpan preferensi ke IndexedDB"]
  SimpanPref --> Unduh["Tekan Unduh"]
  Unduh --> Stream["GET /api/download (stream)"]
  Stream --> Progres["Indikator progres dan tombol Batalkan"]
  Progres --> Hasil{"Hasil unduhan?"}
  Hasil -->|"Batal"| Batal["Simpan riwayat status dibatalkan"]
  Hasil -->|"Gagal atau byte tidak lengkap"| Gagal["Pesan galat dan simpan riwayat status gagal"]
  Hasil -->|"Semua byte diterima"| Sukses["File tiktok_kode_kualitas tersimpan di Unduhan"]
  Sukses --> SimpanRiwayat["Simpan riwayat status selesai"]
  Batal --> Input
  Gagal --> Input
  SimpanRiwayat --> ListRiwayat
  ListRiwayat --> AksiRiwayat{"Aksi pada item riwayat?"}
  AksiRiwayat -->|"Unduh ulang"| Stream
  AksiRiwayat -->|"Salin link asli"| SalinLink["Link asli disalin ke clipboard"]
  AksiRiwayat -->|"Hapus satu"| KonfSatu{"Konfirmasi hapus?"}
  AksiRiwayat -->|"Hapus semua"| KonfSemua{"Konfirmasi hapus semua?"}
  KonfSatu -->|"Ya"| HapusSatu["Item dihapus dari IndexedDB"]
  KonfSatu -->|"Tidak"| ListRiwayat
  KonfSemua -->|"Ya"| HapusSemua["Semua riwayat dihapus"]
  KonfSemua -->|"Tidak"| ListRiwayat
  HapusSatu --> ListRiwayat
  HapusSemua --> Kosong
  SalinLink --> ListRiwayat
  Buka --> CaraPakai["Buka Cara Pakai (/cara-pakai)"]
  CaraPakai --> Buka
```

## 2. Database / Data Store ERD

```mermaid
erDiagram
  DOWNLOADS {
    string id PK
    string sourceUrl
    string videoCode
    string title
    string creatorName
    string thumbnailUrl
    string format
    string quality
    number fileSizeBytes
    string status
    string createdAt
  }
  PREFERENCES {
    string key PK
    string defaultFormat
    string defaultQuality
  }
  VIDEO_INFO {
    string videoCode PK
    string title
    string creatorName
    string thumbnailUrl
    number durationSeconds
  }
  DOWNLOAD_OPTIONS {
    string id PK
    string videoCode FK
    string format
    string quality
    number estimatedSizeBytes
    boolean available
    string unavailableReason
  }
  VIDEO_INFO ||--o{ DOWNLOAD_OPTIONS : "menyediakan"
  VIDEO_INFO ||--o{ DOWNLOADS : "menjadi sumber"
  PREFERENCES ||--o{ DOWNLOADS : "menentukan pilihan awal"
```

## 3. Peta Rute & Halaman

| Rute / Halaman | Akses | Fungsi Utama | Aksi Berikutnya |
| :--- | :--- | :--- | :--- |
| `/` | Publik, tanpa login | Input link, pratinjau, pilih format dan kualitas, unduh, riwayat 20 unduhan terakhir | Panggil getVideoInfo, tekan Unduh, kelola riwayat, buka /cara-pakai |
| Server Action `getVideoInfo` (`actions.ts`) | Publik, dibatasi laju per IP | Validasi link, ambil metadata dan daftar kualitas dari sumber | Tampilkan pratinjau atau pesan galat |
| `GET /api/download` (`src/app/api/download/route.ts`) | Publik, dibatasi laju per IP | Stream file tanpa watermark dengan header Content-Disposition `tiktok_{kodeVideo}_{kualitas}.{ekstensi}` | Progres, simpan riwayat selesai, gagal, atau dibatalkan |
| `/cara-pakai` | Publik, tanpa login | Panduan 3 langkah dan pertanyaan umum (fase 3) | Kembali ke `/` |
| `/manifest.webmanifest` | Publik | Manifest PWA dasar agar bisa dipasang ke layar utama (fase 3) | Pasang ke layar utama |
