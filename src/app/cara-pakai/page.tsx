import type { Metadata } from "next";
import Link from "next/link";
import { ChevronLeftIcon } from "@/components/Icons";
import { ThemeToggle } from "@/components/ThemeToggle";
import { APP_NAME } from "@/lib/app-config";

export const metadata: Metadata = {
  title: `Cara Pakai | ${APP_NAME}`,
  description:
    "Panduan singkat mengunduh video, foto, carousel, dan story dari TikTok maupun Instagram.",
};

const STEPS = [
  {
    number: "01",
    title: "Salin link atau siapkan @username",
    detail:
      "Salin link video, foto slideshow, atau story publik dari TikTok, atau link post, Reels, carousel, dan story dari Instagram. Untuk melihat semua story aktif Instagram, kamu juga cukup mengetik @username.",
  },
  {
    number: "02",
    title: "Tempel di satu kotak pintar",
    detail:
      "Tempel langsung di kolom utama. Aplikasi otomatis mengenali platform dari link yang ditempel tanpa perlu memilih tab secara manual.",
  },
  {
    number: "03",
    title: "Unduh satuan atau semua slide",
    detail:
      "Untuk video TikTok, pilih MP4 (360p sampai 1080p) atau MP3. Untuk carousel atau foto slideshow, tekan Unduh pada slide tertentu atau tekan Unduh Semua untuk menyimpan berurutan.",
  },
] as const;

const FAQS = [
  {
    question: "Apakah link atau file saya disimpan di server?",
    answer:
      "Tidak. Server hanya meneruskan file sementara langsung ke browser kamu. Riwayat 20 unduhan terbaru per platform disimpan lokal di perangkat kamu sendiri (IndexedDB).",
  },
  {
    question: "Bagaimana cara mengunduh Instagram Story?",
    answer:
      "Instagram Story membutuhkan cookie sesi Instagram lokal. Tambahkan variabel INSTAGRAM_COOKIE di file .env.local pada komputer kamu (disarankan memakai akun kedua), lalu restart server. Nilai cookie hanya dibaca di server dan tidak pernah dikirim ke browser.",
  },
  {
    question: "Kenapa video TikTok 1080p minta codec HEVC di Windows Media Player?",
    answer:
      "File 1080p dari TikTok sering memakai format HEVC (H.265) yang codec-nya tidak gratis di Windows Media Player bawaan. Kamu bisa memutarnya gratis memakai VLC Media Player atau Chrome/Edge, atau pilih 720p (H.264) agar langsung jalan di semua perangkat.",
  },
  {
    question: "Kenapa carousel Instagram kadang hanya menampilkan foto?",
    answer:
      "Tanpa cookie sesi, halaman embed publik Instagram terkadang hanya menyediakan gambar sampul untuk slide tertentu. Isi INSTAGRAM_COOKIE di .env.local jika ingin mengambil versi penuh semua slide.",
  },
  {
    question: "Kenapa akun privat atau postingan terhapus gagal diunduh?",
    answer:
      "Postingan privat membutuhkan izin akun pemiliknya dan postingan yang sudah dihapus tidak lagi tersedia di server sumber.",
  },
  {
    question: "Bagaimana cara pasang ke HP Android dan di mana file tersimpan?",
    answer:
      "Buka situs ini lewat Chrome di HP Android, lalu tekan tombol Pasang yang muncul (atau menu titik tiga Chrome lalu pilih Install App). Setelah terpasang, kamu bisa langsung kirim link dari tombol Bagikan di TikTok atau Instagram ke aplikasi ini. Semua file MP4, MP3, atau JPG otomatis tersimpan di folder Downloads HP kamu.",
  },
] as const;

export default function CaraPakaiPage() {
  return (
    <div className="mx-auto flex min-h-dvh w-full max-w-lg flex-col px-4 py-6">
      <header className="mb-6">
        <div className="flex items-center justify-between gap-3">
          <Link
            href="/"
            className="inline-flex min-h-11 items-center gap-1 rounded-control pr-3 text-sm font-semibold text-accent hover:text-accent-hover"
          >
            <ChevronLeftIcon className="h-4 w-4" />
            <span>Kembali ke Beranda</span>
          </Link>
          <ThemeToggle />
        </div>

        <h1 className="mt-2 text-2xl font-bold tracking-tight text-ink">
          Cara Pakai
        </h1>
        <p className="mt-1 text-sm leading-relaxed text-ink-muted">
          Tiga langkah singkat untuk menyimpan video, foto, carousel, dan story
          dari TikTok atau Instagram.
        </p>
      </header>

      <main className="flex-1 space-y-8">
        <section aria-labelledby="steps-heading" className="space-y-3">
          <h2 id="steps-heading" className="text-base font-bold text-ink">
            Langkah unduh
          </h2>
          <ol className="divide-y divide-border rounded-card border border-border bg-surface">
            {STEPS.map((step) => (
              <li key={step.number} className="flex gap-3.5 p-4">
                <span className="mt-0.5 font-mono text-sm font-semibold tabular-nums text-accent">
                  {step.number}
                </span>
                <div>
                  <h3 className="text-sm font-semibold text-ink">
                    {step.title}
                  </h3>
                  <p className="mt-1 text-xs leading-relaxed text-ink-muted">
                    {step.detail}
                  </p>
                </div>
              </li>
            ))}
          </ol>
        </section>

        <section aria-labelledby="faq-heading" className="space-y-3">
          <h2 id="faq-heading" className="text-base font-bold text-ink">
            Pertanyaan umum
          </h2>
          <div className="space-y-2.5">
            {FAQS.map((faq) => (
              <details
                key={faq.question}
                className="group rounded-card border border-border bg-surface px-4 py-1"
              >
                <summary className="flex min-h-11 items-center justify-between gap-2 py-2 text-sm font-semibold text-ink">
                  <span>{faq.question}</span>
                </summary>
                <p className="pb-3.5 text-xs leading-relaxed text-ink-muted">
                  {faq.answer}
                </p>
              </details>
            ))}
          </div>
        </section>

        <div className="pt-1">
          <Link
            href="/"
            className="inline-flex min-h-12 w-full items-center justify-center rounded-control bg-accent px-5 text-sm font-semibold text-surface transition-colors hover:bg-accent-hover active:bg-accent-active"
          >
            Mulai unduh media
          </Link>
        </div>
      </main>

      <footer className="mt-8 border-t border-border pt-4 text-xs leading-relaxed text-ink-muted">
        Unduh hanya untuk keperluan pribadi dan hormati hak cipta pembuat
        konten.
      </footer>
    </div>
  );
}
