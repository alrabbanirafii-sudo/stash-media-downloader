"use client";

export type DownloadPlatform = "tiktok" | "instagram" | "x";
export type MediaKind = "video" | "photo" | "carousel" | "story";
export type DownloadFormat = "mp4" | "mp3" | "jpg";
export type VideoQuality = "360p" | "540p" | "720p" | "1080p";
export type DownloadStatus = "selesai" | "gagal" | "dibatalkan";
export type ThemeMode = "light" | "dark";

export interface DownloadRecord {
  id: string;
  platform?: DownloadPlatform;
  mediaKind?: MediaKind;
  slideIndex?: number | null;
  sourceUrl: string;
  videoCode: string;
  title: string;
  creatorName: string;
  thumbnailUrl: string;
  format: DownloadFormat;
  quality: VideoQuality | null;
  fileSizeBytes: number;
  status: DownloadStatus;
  createdAt: string;
}

export type AddDownloadInput = Omit<DownloadRecord, "id" | "createdAt">;

export interface Preferences {
  defaultFormat: DownloadFormat;
  defaultQuality: VideoQuality;
  theme?: ThemeMode;
  activePlatform?: DownloadPlatform;
}

interface StoredPreferences extends Preferences {
  key: string;
}

const DB_NAME = "tiktok-downloader";
const DB_VERSION = 1;
const STORE_DOWNLOADS = "downloads";
const STORE_PREFERENCES = "preferences";
const PREFERENCES_KEY = "user";
const MAX_DOWNLOAD_HISTORY = 20;

export const DEFAULT_PREFERENCES: Preferences = {
  defaultFormat: "mp4",
  defaultQuality: "720p",
};

function ensureIndexedDb(): IDBFactory {
  if (typeof window === "undefined" || !("indexedDB" in window) || !window.indexedDB) {
    throw new Error(
      "Riwayat lokal tidak tersedia di browser ini. Unduhan tetap bisa dipakai seperti biasa."
    );
  }
  return window.indexedDB;
}

function mapStorageError(error: unknown, fallback: string): Error {
  if (error instanceof DOMException) {
    if (error.name === "QuotaExceededError") {
      return new Error(
        "Penyimpanan perangkat penuh. Hapus sebagian riwayat agar bisa menyimpan item baru."
      );
    }
    if (error.name === "SecurityError" || error.name === "InvalidStateError") {
      return new Error(
        "Penyimpanan lokal diblokir (mungkin mode privat). Unduhan tetap bisa dipakai seperti biasa."
      );
    }
  }
  if (error instanceof Error && error.message) {
    return error;
  }
  return new Error(fallback);
}

/**
 * Format Date ke ISO 8601 dengan offset tetap +07:00 (WIB),
 * contoh: 2026-12-26T08:15:00+07:00.
 */
export function formatIsoPlus07(date: Date = new Date()): string {
  const jakartaMs = date.getTime() + 7 * 60 * 60 * 1000;
  const shifted = new Date(jakartaMs);
  const pad = (n: number) => String(n).padStart(2, "0");

  const year = shifted.getUTCFullYear();
  const month = pad(shifted.getUTCMonth() + 1);
  const day = pad(shifted.getUTCDate());
  const hour = pad(shifted.getUTCHours());
  const minute = pad(shifted.getUTCMinutes());
  const second = pad(shifted.getUTCSeconds());

  return `${year}-${month}-${day}T${hour}:${minute}:${second}+07:00`;
}

function generateId(): string {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return crypto.randomUUID();
  }
  return `dl-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
}

function openDb(): Promise<IDBDatabase> {
  const idb = ensureIndexedDb();

  return new Promise((resolve, reject) => {
    let request: IDBOpenDBRequest;
    try {
      request = idb.open(DB_NAME, DB_VERSION);
    } catch (error) {
      reject(
        mapStorageError(
          error,
          "Riwayat tidak bisa dibuka di browser ini. Unduhan tetap bisa dipakai seperti biasa."
        )
      );
      return;
    }

    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains(STORE_DOWNLOADS)) {
        const downloadsStore = db.createObjectStore(STORE_DOWNLOADS, {
          keyPath: "id",
        });
        downloadsStore.createIndex("createdAt", "createdAt", { unique: false });
      }
      if (!db.objectStoreNames.contains(STORE_PREFERENCES)) {
        db.createObjectStore(STORE_PREFERENCES, { keyPath: "key" });
      }
    };

    request.onsuccess = () => {
      resolve(request.result);
    };

    request.onerror = () => {
      reject(
        mapStorageError(
          request.error,
          "Riwayat tidak bisa dibuka di browser ini. Unduhan tetap bisa dipakai seperti biasa."
        )
      );
    };

    request.onblocked = () => {
      reject(
        new Error(
          "Penyimpanan lokal sedang dipakai tab lain. Muat ulang halaman lalu coba lagi."
        )
      );
    };
  });
}

function awaitRequest<T>(request: IDBRequest<T>, errorMessage: string): Promise<T> {
  return new Promise((resolve, reject) => {
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(mapStorageError(request.error, errorMessage));
  });
}

function awaitTransaction(tx: IDBTransaction, errorMessage: string): Promise<void> {
  return new Promise((resolve, reject) => {
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(mapStorageError(tx.error, errorMessage));
    tx.onabort = () => reject(mapStorageError(tx.error, errorMessage));
  });
}

function isValidPlatform(value: unknown): value is DownloadPlatform {
  return value === "tiktok" || value === "instagram" || value === "x";
}

function normalizeRecordPlatform(record: DownloadRecord): DownloadPlatform {
  return isValidPlatform(record.platform) ? record.platform : "tiktok";
}

async function trimOldDownloads(
  db: IDBDatabase,
  platform: DownloadPlatform
): Promise<void> {
  const tx = db.transaction(STORE_DOWNLOADS, "readwrite");
  const store = tx.objectStore(STORE_DOWNLOADS);
  const index = store.index("createdAt");

  let seen = 0;
  const cursorReq = index.openCursor(null, "prev");

  await new Promise<void>((resolve, reject) => {
    cursorReq.onsuccess = () => {
      const cursor = cursorReq.result;
      if (!cursor) {
        resolve();
        return;
      }
      const value = cursor.value as DownloadRecord;
      if (normalizeRecordPlatform(value) === platform) {
        seen += 1;
        if (seen > MAX_DOWNLOAD_HISTORY) {
          cursor.delete();
        }
      }
      cursor.continue();
    };
    cursorReq.onerror = () => {
      reject(
        mapStorageError(cursorReq.error, "Gagal merapikan riwayat unduhan lama.")
      );
    };
  });

  await awaitTransaction(tx, "Gagal merapikan riwayat unduhan lama.");
}

export async function addDownload(input: AddDownloadInput): Promise<DownloadRecord> {
  const db = await openDb();
  try {
    const platform: DownloadPlatform = isValidPlatform(input.platform)
      ? input.platform
      : "tiktok";
    const record: DownloadRecord = {
      ...input,
      platform,
      id: generateId(),
      createdAt: formatIsoPlus07(new Date()),
    };

    const tx = db.transaction(STORE_DOWNLOADS, "readwrite");
    const store = tx.objectStore(STORE_DOWNLOADS);
    await awaitRequest(store.put(record), "Gagal menyimpan item ke riwayat.");
    await awaitTransaction(tx, "Gagal menyimpan item ke riwayat.");

    await trimOldDownloads(db, platform);
    return record;
  } finally {
    db.close();
  }
}

export async function listDownloads(
  platform?: DownloadPlatform
): Promise<DownloadRecord[]> {
  const db = await openDb();
  try {
    const tx = db.transaction(STORE_DOWNLOADS, "readonly");
    const store = tx.objectStore(STORE_DOWNLOADS);
    const index = store.index("createdAt");
    const items: DownloadRecord[] = [];

    await new Promise<void>((resolve, reject) => {
      const cursorReq = index.openCursor(null, "prev");
      cursorReq.onsuccess = () => {
        const cursor = cursorReq.result;
        if (!cursor || items.length >= MAX_DOWNLOAD_HISTORY) {
          resolve();
          return;
        }
        const value = cursor.value as DownloadRecord;
        if (!platform || normalizeRecordPlatform(value) === platform) {
          items.push({
            ...value,
            platform: normalizeRecordPlatform(value),
          });
        }
        cursor.continue();
      };
      cursorReq.onerror = () => {
        reject(mapStorageError(cursorReq.error, "Gagal memuat riwayat unduhan."));
      };
    });

    return items;
  } finally {
    db.close();
  }
}

export async function deleteDownload(id: string): Promise<void> {
  const db = await openDb();
  try {
    const tx = db.transaction(STORE_DOWNLOADS, "readwrite");
    const store = tx.objectStore(STORE_DOWNLOADS);
    await awaitRequest(store.delete(id), "Gagal menghapus item dari riwayat.");
    await awaitTransaction(tx, "Gagal menghapus item dari riwayat.");
  } finally {
    db.close();
  }
}

export async function clearDownloads(
  platform?: DownloadPlatform
): Promise<void> {
  const db = await openDb();
  try {
    const tx = db.transaction(STORE_DOWNLOADS, "readwrite");
    const store = tx.objectStore(STORE_DOWNLOADS);
    if (!platform) {
      await awaitRequest(store.clear(), "Gagal mengosongkan riwayat unduhan.");
      await awaitTransaction(tx, "Gagal mengosongkan riwayat unduhan.");
      return;
    }

    await new Promise<void>((resolve, reject) => {
      const cursorReq = store.openCursor();
      cursorReq.onsuccess = () => {
        const cursor = cursorReq.result;
        if (!cursor) {
          resolve();
          return;
        }
        const value = cursor.value as DownloadRecord;
        if (normalizeRecordPlatform(value) === platform) {
          cursor.delete();
        }
        cursor.continue();
      };
      cursorReq.onerror = () => {
        reject(
          mapStorageError(cursorReq.error, "Gagal mengosongkan riwayat unduhan.")
        );
      };
    });

    await awaitTransaction(tx, "Gagal mengosongkan riwayat unduhan.");
  } finally {
    db.close();
  }
}

export async function getPreferences(): Promise<Preferences> {
  const db = await openDb();
  try {
    const tx = db.transaction(STORE_PREFERENCES, "readonly");
    const store = tx.objectStore(STORE_PREFERENCES);
    const stored = (await awaitRequest(
      store.get(PREFERENCES_KEY),
      "Gagal memuat preferensi."
    )) as StoredPreferences | undefined;

    if (!stored) {
      return { ...DEFAULT_PREFERENCES };
    }

    return {
      defaultFormat: stored.defaultFormat === "mp3" ? "mp3" : "mp4",
      defaultQuality:
        stored.defaultQuality === "360p" ||
        stored.defaultQuality === "540p" ||
        stored.defaultQuality === "720p" ||
        stored.defaultQuality === "1080p"
          ? stored.defaultQuality
          : DEFAULT_PREFERENCES.defaultQuality,
      ...(stored.theme === "light" || stored.theme === "dark"
        ? { theme: stored.theme }
        : {}),
      ...(isValidPlatform(stored.activePlatform)
        ? { activePlatform: stored.activePlatform }
        : {}),
    };
  } finally {
    db.close();
  }
}

export async function setPreferences(
  prefs: Partial<Preferences>
): Promise<Preferences> {
  const db = await openDb();
  try {
    const tx = db.transaction(STORE_PREFERENCES, "readwrite");
    const store = tx.objectStore(STORE_PREFERENCES);
    const existing = (await awaitRequest(
      store.get(PREFERENCES_KEY),
      "Gagal memuat preferensi."
    )) as StoredPreferences | undefined;

    const mergedPlatform = prefs.activePlatform ?? existing?.activePlatform;
    const merged: Preferences = {
      defaultFormat:
        prefs.defaultFormat ??
        (existing?.defaultFormat === "mp3" ? "mp3" : DEFAULT_PREFERENCES.defaultFormat),
      defaultQuality:
        prefs.defaultQuality ??
        (existing?.defaultQuality === "360p" ||
        existing?.defaultQuality === "540p" ||
        existing?.defaultQuality === "720p" ||
        existing?.defaultQuality === "1080p"
          ? existing.defaultQuality
          : DEFAULT_PREFERENCES.defaultQuality),
      ...((prefs.theme ?? existing?.theme) === "light" ||
      (prefs.theme ?? existing?.theme) === "dark"
        ? { theme: prefs.theme ?? existing?.theme }
        : {}),
      ...(isValidPlatform(mergedPlatform)
        ? { activePlatform: mergedPlatform }
        : {}),
    };

    const payload: StoredPreferences = {
      key: PREFERENCES_KEY,
      ...merged,
    };
    await awaitRequest(store.put(payload), "Gagal menyimpan preferensi.");
    await awaitTransaction(tx, "Gagal menyimpan preferensi.");
    return merged;
  } finally {
    db.close();
  }
}
