export default function HomePage() {
  return (
    <div className="mx-auto flex min-h-[calc(100dvh-3px)] w-full max-w-md flex-col px-4 py-6">
      <header className="mb-6">
        <h1 className="text-2xl font-bold tracking-tight text-ink">
          Unduh video TikTok tanpa watermark
        </h1>
        <p className="mt-1.5 text-sm leading-relaxed text-ink-muted">
          Tanpa login, tanpa iklan, dan tidak menyimpan data di server.
        </p>
      </header>

      <main className="flex-1 space-y-4">
        <section
          aria-label="Kolom unduhan"
          className="rounded-card border border-border bg-surface p-4"
        >
          <p className="text-sm text-ink-muted">
            Salin link video dari TikTok, lalu tempel di sini
          </p>
        </section>

        <section
          aria-label="Status"
          className="rounded-card border border-dashed border-border bg-surface-subtle/60 p-4 text-center"
        >
          <p className="text-xs text-ink-muted">
            Area pratinjau, progres, dan riwayat lokal siap dipasang di tahap
            berikutnya.
          </p>
        </section>
      </main>

      <footer className="mt-8 border-t border-border pt-4 text-xs leading-relaxed text-ink-muted">
        Unduh hanya untuk keperluan pribadi. Hormati hak cipta pembuat konten.
      </footer>
    </div>
  );
}
