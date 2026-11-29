import type { SelloRecord } from "./types";

const storageKey = (address: string) => `sello:records:${address.toLowerCase()}`;

export function listLocalRecords(address: string): SelloRecord[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(storageKey(address));
    if (!raw) return [];
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed
      .filter(
        (item): item is SelloRecord =>
          typeof item === "object" &&
          item !== null &&
          typeof (item as SelloRecord).fingerprint === "string" &&
          typeof (item as SelloRecord).title === "string",
      )
      .map((item) => ({ ...item, source: "local" as const }));
  } catch {
    return [];
  }
}

export function saveLocalRecord(record: SelloRecord): void {
  if (typeof window === "undefined") return;
  try {
    const key = storageKey(record.registeredBy);
    const existing = listLocalRecords(record.registeredBy);
    const next = [
      { ...record, source: "local" as const },
      ...existing.filter((item) => item.fingerprint !== record.fingerprint),
    ];
    window.localStorage.setItem(key, JSON.stringify(next.slice(0, 100)));
  } catch {
    // localStorage lleno o bloqueado: el registro igual vive on-chain
  }
}