import type { Metadata } from "next";
import Link from "next/link";
import { ChevronLeftIcon } from "@/components/Icons";
import { ThemeToggle } from "@/components/ThemeToggle";

export const metadata: Metadata = {
  title: "Cara Pakai | TikTok Downloader Tanpa Watermark",
  description:
    "Panduan 3 langkah mengunduh video TikTok tanpa watermark dan pertanyaan umum.",
};

const STEPS = [
  {
    number: "01",
    title: "Salin link dari TikTok",
    detail:
      "Buka video publik di aplikasi atau situs TikTok, ketuk tombol Bagikan, lalu pilih Salin Tautan.",
  },
  {
    number: "02",
    title: "Tempel link dan pilih kualitas",
    detail:
      "Kembali ke halaman utama, tekan Tempel dari Clipboard atau tempel manual di kolom link. Setelah pratinjau muncul, pilih MP4 (360p sampai 1080p sesuai sumber) atau MP3.",
  },
  {
    number: "03",
    title: "Unduh tanpa watermark",
    detail:
      "Tekan Unduh dan tunggu progres selesai. File akan tersimpan di folder Unduhan dengan nama tiktok_{kodeVideo}_{kualitas}.mp4.",
  },
] as const;

const FAQS = [
  {
    question: "Apakah alat ini gratis dan butuh login?",
    answer:
      "Gratis dan tanpa akun. Tidak ada iklan pop-up, tidak ada pendaftaran, dan tidak ada pelacak pihak ketiga.",
  },
  {
    question: "Apakah link atau video saya disimpan di server?",
    answer:
      "Tidak. Server hanya mengambil info video sementara dan menyalurkan file langsung ke browser kamu. Riwayat 20 unduhan terakhir disimpan hanya di perangkat kamu sendiri (IndexedDB).",
  },
  {
    question: "Kenapa video privat atau yang sudah dihapus gagal diunduh?",
    answer:
      "Video privat membutuhkan login TikTok pemiliknya dan video yang dihapus sudah tidak tersedia di sumber, sehingga alat ini tidak bisa mengaksesnya.",
  },
  {
    question: "Kenapa resolusi 1080p atau 720p kadang tidak aktif?",
    answer:
      "Daftar kualitas mengikuti file yang benar-benar tersedia dari sumber video asli. Jika sumber hanya menyediakan 540p, opsi yang lebih tinggi dinonaktifkan dengan keterangan jelas.",
  },
  {
    question: "Kenapa video 1080p minta codec HEVC di Windows Media Player?",
    answer:
      "File 1080p dari TikTok sering memakai format HEVC (H.265) yang codec-nya tidak gratis di Windows Media Player bawaan. Kamu bisa memutarnya gratis memakai VLC Media Player atau Chrome/Edge, atau unduh pilihan 720p (H.264) agar langsung jalan di semua perangkat.",
  },
  {
    question: "Apa bedanya format MP4 dan MP3?",
    answer:
      "MP4 menyimpan video lengkap tanpa watermark beserta suara. MP3 hanya menyimpan audio saja dari video tersebut.",
  },
] as const;

export default function CaraPakaiPage() {
  return (
    <div className="mx-auto flex min-h-[calc(100dvh-3px)] w-full max-w-lg flex-col px-4 py-6">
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
          Tiga langkah singkat untuk menyimpan video TikTok tanpa watermark di
          HP atau komputer.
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
            Mulai unduh video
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
