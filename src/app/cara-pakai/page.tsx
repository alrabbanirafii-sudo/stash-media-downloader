import type { Metadata } from "next";
import Link from "next/link";
import { ChevronLeftIcon } from "@/components/Icons";
import { ThemeToggle } from "@/components/ThemeToggle";
import { APP_NAME } from "@/lib/app-config";

export const metadata: Metadata = {
  title: `Cara Pakai | ${APP_NAME}`,
  description:
    "Panduan singkat menyimpan video dan foto dari TikTok, Instagram, maupun X dengan Stash.",
};

const STEPS = [
  {
    number: "01",
    title: "Salin link dari TikTok, Instagram, atau X",
    detail:
      "Buka postingan publik (video atau foto slideshow TikTok, foto/carousel Instagram, atau video, GIF, foto, dan Quote Tweet X), tekan Bagikan, lalu pilih Salin Tautan.",
  },
  {
    number: "02",
    title: "Tempel di kotak utama Stash",
    detail:
      "Stash otomatis mengenali platform dari link yang kamu tempel. Setelah terpasang di Android, kamu juga bisa tekan Bagikan langsung ke Stash.",
  },
  {
    number: "03",
    title: "Pilih kualitas lalu unduh",
    detail:
      "Untuk video TikTok dan X, pilih kualitas MP4 yang tersedia (TikTok juga mendukung MP3). Untuk GIF, carousel, atau multi-media, unduh satu per satu atau tekan Unduh Semua.",
  },
] as const;

const FAQS = [
  {
    question: "Apakah riwayat unduhan saya terlihat orang lain?",
    answer:
      "Tidak. Riwayat disimpan 100% di browser perangkat masing-masing (IndexedDB). Server tidak menyimpan file maupun catatan link.",
  },
  {
    question: "Apa saja yang didukung dari X (Twitter)?",
    answer:
      "Video publik dengan pilihan resolusi asli (H.264), GIF (tersimpan sebagai MP4), foto dan multi-media (2 sampai 4 item), serta media di dalam Quote Tweet jika post luarnya hanya teks. X belum menyediakan unduhan audio MP3 terpisah.",
  },
  {
    question: "Bagaimana cara pasang Stash di HP Android?",
    answer:
      "Buka Stash lewat Chrome di HP Android, lalu tekan tombol Pasang (atau menu titik tiga Chrome lalu pilih Install App). Semua hasil unduhan otomatis masuk ke folder Downloads HP kamu.",
  },
  {
    question: "Kenapa video TikTok 1080p minta codec HEVC di Windows Media Player?",
    answer:
      "File 1080p dari TikTok sering memakai format HEVC (H.265) yang codec-nya tidak gratis di Windows Media Player bawaan. Putar gratis dengan VLC atau Chrome/Edge, atau pilih 720p (H.264).",
  },
  {
    question: "Apa yang belum didukung?",
    answer:
      "Akun privat, postingan yang sudah dihapus, post X yang hanya berisi teks atau kartu berita, X Spaces/Live, serta Instagram Story dan Highlight belum didukung.",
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
            <span>Kembali ke {APP_NAME}</span>
          </Link>
          <ThemeToggle />
        </div>

        <h1 className="mt-2 text-2xl font-bold tracking-tight text-ink">
          Cara Pakai
        </h1>
        <p className="mt-1 text-sm text-ink-muted">
          Tiga langkah singkat menyimpan video & foto TikTok, Instagram, dan X.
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
            Mulai pakai {APP_NAME}
          </Link>
        </div>
      </main>

      <footer className="mt-8 border-t border-border pt-4 text-xs text-ink-muted">
        Unduh hanya untuk keperluan pribadi dan hormati hak cipta pembuat
        konten.
      </footer>
    </div>
  );
}
