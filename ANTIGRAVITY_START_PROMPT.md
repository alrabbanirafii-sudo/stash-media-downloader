[Langkah 0 - Prompt Onboarding Workspace untuk Antigravity: TikTok Downloader Tanpa Watermark]
Kamu akan membantu membangun aplikasi "TikTok Downloader Tanpa Watermark" secara bertahap menggunakan dokumen konteks di folder proyek ini (AGENTS.md, PRD.md, TASKS.md, FLOW.md, DESIGN.md).
Tugas Onboarding (lakukan sekarang sebelum mulai ngoding fitur):
1. Cek apakah folder workspace saat ini sudah memiliki package.json atau masih folder awal yang baru berisi dokumen konteks dari AI-Planner. Jika masih kosong, catat langkah scaffold proyek awal sebelum mengeksekusi task pertama.
2. Baca AGENTS.md (jika ada) dan PRD.md untuk memahami aturan proyek, tujuan produk, alur pengguna, arsitektur, skema penyimpanan data, dan batasan v1.
   - Baca `FLOW.md` untuk memahami peta rute halaman, diagram alur, dan relasi entitas (ERD).
   - Baca `DESIGN.md` untuk memahami UX Brief (inventaris layar, hierarki informasi, state matrix) dan cek apakah visual tokens didelegasikan ke skill desainmu atau sudah dikunci oleh user.
   - Pastikan Git siap: cek apakah repo sudah `git init` dan punya `.gitignore`, pastikan berada di branch `dev` (buat dari `main` jika belum ada), dan tautkan remote `origin` ke `https://github.com/alrabbanirafii-sudo/tiktok-downloader.git`.
3. Baca TASKS.md untuk melihat pembagian fase, urutan task, dan kriteria selesai (acceptance criteria).
4. Ringkas pemahamanmu dalam 4-5 poin singkat dan periksa apakah folder proyek siap untuk mengeksekusi task berikutnya (T-01: Inisialisasi Next.js App Router dan Tailwind CSS v4).
5. JANGAN menulis kode fitur dulu sebelum saya menempelkan prompt task spesifik dari TASKS.md.
Ringkasan Proyek:
- Ide Awal: bikin tools pendownload video tiktok tanpa watermark
- Stack: Next.js App Router + Tailwind CSS v4 + Server Actions + IndexedDB (riwayat unduhan lokal di perangkat)
- PRD Aktif: Versi 1
Daftar Fase di TASKS.md:
- Fase 1: Fondasi Proyek & Skema Data
- Fase 2: Logika Inti Server
- Fase 3: Antarmuka & Alur Utama
- Fase 4: Validasi & Finishing