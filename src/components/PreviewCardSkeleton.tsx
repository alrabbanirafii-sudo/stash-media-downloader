export function PreviewCardSkeleton() {
  return (
    <div
      role="status"
      aria-live="polite"
      className="rounded-card border border-border bg-surface p-4"
    >
      <p className="mb-3 text-xs font-medium text-ink-muted">
        Mengambil info media...
      </p>
      <div className="flex gap-3">
        <div className="h-[112px] w-[84px] shrink-0 rounded-chip bg-surface-subtle" />
        <div className="min-w-0 flex-1 space-y-2.5 py-1">
          <div className="h-4 w-full rounded bg-surface-subtle" />
          <div className="h-4 w-3/4 rounded bg-surface-subtle" />
          <div className="h-3.5 w-1/2 rounded bg-surface-subtle" />
          <div className="h-5 w-16 rounded bg-surface-subtle" />
        </div>
      </div>
      <div className="mt-4 h-11 w-full rounded-control bg-surface-subtle" />
      <div className="mt-3 grid grid-cols-2 gap-2">
        <div className="h-14 rounded-control bg-surface-subtle" />
        <div className="h-14 rounded-control bg-surface-subtle" />
      </div>
    </div>
  );
}
