# AGENTS.md - Aturan Coding Agent untuk TikTok Downloader Tanpa Watermark

## Konteks Proyek
- **Nama Proyek:** TikTok Downloader Tanpa Watermark
- **Ide Utama:** bikin tools pendownload video tiktok tanpa watermark
- **Stack Utama:** Next.js App Router + Tailwind CSS v4 + Server Actions + IndexedDB (riwayat unduhan lokal di perangkat)
- **Target Platform:** Web App Mobile-First
- **Git Workflow:** Solo (main + dev)
- **Repo GitHub:** https://github.com/alrabbanirafii-sudo/tiktok-downloader

## Sumber Kebenaran (Context Files)
- `PRD.md`: Spesifikasi produk, kebutuhan, alur, skema data, dan batasan v1 (Versi 1).
- `FLOW.md`: Diagram Mermaid User Flow, Database ERD, dan Peta Rute halaman (v1).
- `DESIGN.md`: UX & UI Brief (karakter produk, inventaris layar, state matrix, dan delegasi visual) atau Design System final buatan agent (v1).
- `TASKS.md` & `prompts/*.md`: Daftar task bertahap beserta kriteria selesai.

## Aturan Eksekusi Wajib
1. **Ikuti Satu Sumber Kebenaran Persistensi:** Patuhi arsitektur penyimpanan yang tertulis di `PRD.md` & `FLOW.md` (jangan mencampur localStorage dan DB server secara bertentangan).
2. **Rancang Visual via Skill Agent & Patuhi UX Brief (`DESIGN.md`):** Baca `DESIGN.md` untuk inventaris layar, hierarki informasi, micro-copy, dan state matrix. Jika `DESIGN.md` masih berupa UX Brief (belum mengunci token visual), rancang Design System orisinalmu sendiri (palet warna, tipografi, spacing, radius) menggunakan skill desain yang terpasang di workspace (misal `antislop`, `impeccable`, `ui-ux-pro-max`) sebelum menulis komponen UI; jika user sudah mengimpor/menyimpan Design System final di `DESIGN.md`, patuhi token tersebut. Untuk referensi `designs/*.html`, hapus Tailwind Play CDN & `window.alert()` saat konversi ke kode produksi.
3. **Kerjakan Task Secara Atomik:** Fokus pada 1 kode task di `TASKS.md` per sesi, penuhi semua Acceptance Criteria, dan tangani empty/loading/error state.
4. **Verifikasi Sebelum Selesai:** Setelah mengubah kode, selalu jalankan build/typecheck/lint (`npm run lint`, `npx tsc --noEmit`, `npm run build` atau sesuai stack) dan pastikan tidak ada error.
5. **Disiplin Git & Branching (Solo `main + dev`):** Dilarang ngoding langsung di `main`. Kerjakan perubahan di branch `dev`, commit berkala dengan pesan jelas setelah lulus lint/typecheck/build lalu langsung push ke GitHub (`git push origin dev`) agar progres tercatat online, dan merge/push ke `main` hanya setelah dites dan disetujui user.
