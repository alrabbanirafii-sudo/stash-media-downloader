"use client";

import { useEffect, useState } from "react";
import { CloseIcon, DownloadIcon } from "./Icons";

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
}

export function PwaInstallPrompt() {
  const [deferredPrompt, setDeferredPrompt] =
    useState<BeforeInstallPromptEvent | null>(null);
  const [dismissed, setDismissed] = useState(false);

  useEffect(() => {
    if (typeof window === "undefined") return;

    if ("serviceWorker" in navigator) {
      void navigator.serviceWorker
        .register("/sw.js", { scope: "/", updateViaCache: "none" })
        .catch(() => {
          // Diamkan bila browser menolak registrasi service worker.
        });
    }

    const handleBeforeInstall = (event: Event) => {
      event.preventDefault();
      setDeferredPrompt(event as BeforeInstallPromptEvent);
    };

    const handleInstalled = () => {
      setDeferredPrompt(null);
      setDismissed(true);
    };

    window.addEventListener("beforeinstallprompt", handleBeforeInstall);
    window.addEventListener("appinstalled", handleInstalled);
    return () => {
      window.removeEventListener("beforeinstallprompt", handleBeforeInstall);
      window.removeEventListener("appinstalled", handleInstalled);
    };
  }, []);

  async function handleInstall() {
    if (!deferredPrompt) return;
    try {
      await deferredPrompt.prompt();
      const choice = await deferredPrompt.userChoice;
      if (choice.outcome === "accepted") {
        setDismissed(true);
      }
    } catch {
      // Diamkan bila prompt dibatalkan sistem.
    } finally {
      setDeferredPrompt(null);
    }
  }

  if (dismissed || !deferredPrompt) {
    return null;
  }

  return (
    <div
      role="region"
      aria-label="Pasang aplikasi ke HP"
      className="flex flex-col gap-2.5 rounded-card border border-border-strong bg-surface p-3.5 sm:flex-row sm:items-center sm:justify-between"
    >
      <div className="min-w-0 flex-1">
        <p className="text-xs font-semibold text-ink">
          Pasang ke layar utama HP Android
        </p>
        <p className="mt-0.5 text-xs leading-relaxed text-ink-muted">
          Buka layar penuh seperti aplikasi dan bisa langsung terima tombol
          Bagikan dari TikTok atau Instagram.
        </p>
      </div>

      <div className="flex items-center gap-2">
        <button
          type="button"
          onClick={() => void handleInstall()}
          className="inline-flex min-h-11 flex-1 items-center justify-center gap-1.5 rounded-control bg-accent px-3.5 text-xs font-semibold text-surface transition-colors hover:bg-accent-hover active:bg-accent-active sm:flex-initial"
        >
          <DownloadIcon className="h-3.5 w-3.5" />
          <span>Pasang</span>
        </button>

        <button
          type="button"
          aria-label="Tutup saran pemasangan"
          onClick={() => setDismissed(true)}
          className="inline-flex min-h-11 min-w-11 items-center justify-center rounded-control border border-border bg-surface text-ink-muted transition-colors hover:bg-surface-subtle hover:text-ink"
        >
          <CloseIcon className="h-4 w-4" />
        </button>
      </div>
    </div>
  );
}
