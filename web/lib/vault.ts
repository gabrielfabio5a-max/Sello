export type VaultEntry = {
  fingerprint: `0x${string}`;
  name: string;
  type: string;
  size: number;
  blob: Blob;
  savedAt: number;
};

const DB_NAME = "sello-vault";
const STORE_NAME = "files";
const DB_VERSION = 1;

function openDatabase(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, DB_VERSION);
    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.createObjectStore(STORE_NAME, { keyPath: "fingerprint" });
      }
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

export async function saveVaultEntry(
  fingerprint: `0x${string}`,
  file: File,
): Promise<VaultEntry> {
  const entry: VaultEntry = {
    fingerprint,
    name: file.name,
    type: file.type || "application/octet-stream",
    size: file.size,
    blob: file,
    savedAt: Date.now(),
  };
  const db = await openDatabase();
  await new Promise<void>((resolve, reject) => {
    const transaction = db.transaction(STORE_NAME, "readwrite");
    transaction.objectStore(STORE_NAME).put(entry);
    transaction.oncomplete = () => resolve();
    transaction.onerror = () => reject(transaction.error);
  });
  db.close();
  return entry;
}

export async function listVaultEntries(): Promise<VaultEntry[]> {
  if (typeof window === "undefined" || !("indexedDB" in window)) return [];
  try {
    const db = await openDatabase();
    const entries = await new Promise<VaultEntry[]>((resolve, reject) => {
      const transaction = db.transaction(STORE_NAME, "readonly");
      const request = transaction.objectStore(STORE_NAME).getAll();
      request.onsuccess = () => resolve(request.result as VaultEntry[]);
      request.onerror = () => reject(request.error);
    });
    db.close();
    return entries;
  } catch {
    return [];
  }
}