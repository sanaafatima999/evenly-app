"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  getContactPicker,
  type DeviceContact,
} from "~/lib/device-contacts";

export interface PayContact {
  key: string;
  name: string;
  initials: string;
  userId: string | null;
  phoneLast4: string | null;
  avatarUrl: string | null;
  /** UPI ID shared by a registered Evenly user, when they have saved one. */
  upiVpa: string | null;
  /** True when the contact belongs to a registered Evenly user. */
  registered: boolean;
}

type ContactRow = {
  id?: string;
  name?: string | null;
  phone_last4?: string | null;
  matched_user_id?: string | null;
  matched?: {
    id?: string;
    full_name?: string | null;
    avatar_url?: string | null;
    upi_vpa?: string | null;
  } | null;
};

type LocalContactRecord = {
  id: string;
  name: string;
  phoneHash: string;
  phoneLast4: string;
  createdAt: string;
};

export type ContactStatus = "loading" | "ready" | "error";

const LOCAL_CONTACTS_KEY = "evenly-contacts";
const PERMISSION_KEY = "evenly-contacts-denied";
const MAX_LOCAL_CONTACTS = 2000;

export function initialsFor(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "?";
  return (
    parts
      .slice(0, 2)
      .map((part) => part[0]?.toUpperCase() ?? "")
      .join("") || "?"
  );
}

function normalizeDigits(phone: string): string {
  const digits = phone.replace(/\D/g, "");
  return digits.length > 10 ? digits.slice(-10) : digits;
}

/** On-device SHA-256 (or a simple fallback) so local-only mode never stores raw numbers. */
async function localPhoneHash(digits: string): Promise<string> {
  try {
    if (typeof crypto !== "undefined" && crypto.subtle) {
      const data = new TextEncoder().encode(`evenly-local:${digits}`);
      const digest = await crypto.subtle.digest("SHA-256", data);
      return Array.from(new Uint8Array(digest))
        .map((byte) => byte.toString(16).padStart(2, "0"))
        .join("");
    }
  } catch {}
  let hash = 0;
  for (let i = 0; i < digits.length; i += 1) {
    hash = (hash * 31 + digits.charCodeAt(i)) | 0;
  }
  return `h${Math.abs(hash).toString(16)}`;
}

function readLocalRecords(): LocalContactRecord[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = localStorage.getItem(LOCAL_CONTACTS_KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(
      (entry): entry is LocalContactRecord =>
        Boolean(entry) &&
        typeof entry === "object" &&
        typeof entry.phoneHash === "string" &&
        typeof entry.name === "string",
    );
  } catch {
    return [];
  }
}

function writeLocalRecords(records: LocalContactRecord[]) {
  try {
    localStorage.setItem(
      LOCAL_CONTACTS_KEY,
      JSON.stringify(records.slice(-MAX_LOCAL_CONTACTS)),
    );
  } catch {}
}

function localRecordsToRows(records: LocalContactRecord[]): ContactRow[] {
  return records.map((record) => ({
    id: record.id,
    name: record.name,
    phone_last4: record.phoneLast4,
    matched_user_id: null,
    matched: null,
  }));
}

function mapRow(row: ContactRow, index: number): PayContact {
  const matched = row.matched ?? null;
  const userId = row.matched_user_id ?? matched?.id ?? null;
  const name =
    (matched?.full_name ?? row.name ?? "").trim() || "Unknown contact";
  return {
    key: userId ?? `contact-${row.id ?? row.phone_last4 ?? index}`,
    name,
    initials: initialsFor(name),
    userId,
    phoneLast4: row.phone_last4 ?? null,
    avatarUrl: matched?.avatar_url ?? null,
    upiVpa: matched?.upi_vpa ?? null,
    registered: Boolean(userId),
  };
}

function normalizeRows(rows: ContactRow[]): PayContact[] {
  const byKey = new Map<string, PayContact>();
  rows.forEach((row, index) => {
    const contact = mapRow(row, index);
    const existing = byKey.get(contact.key);
    if (!existing || (!existing.registered && contact.registered)) {
      byKey.set(contact.key, contact);
    }
  });
  return [...byKey.values()].sort((a, b) => {
    if (a.registered !== b.registered) return a.registered ? -1 : 1;
    return a.name.localeCompare(b.name);
  });
}

function errorName(err: unknown): string {
  if (err && typeof err === "object" && "name" in err) {
    return String((err as { name?: unknown }).name ?? "");
  }
  return "";
}

/**
 * Loads the signed-in user's synced contacts and imports new ones from the
 * device. When the sync backend isn't reachable (local-only / offline mode),
 * contacts are kept on this device (hashed, never raw numbers) so the list
 * still works. Once contacts access is denied, the picker is never offered
 * again — the .vcf import fallback stays available instead.
 */
export function usePayContacts() {
  const [contacts, setContacts] = useState<PayContact[]>([]);
  const [status, setStatus] = useState<ContactStatus>("loading");
  const [syncing, setSyncing] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [pickerDenied, setPickerDenied] = useState(false);
  const pickerDeniedRef = useRef(false);
  const canUsePicker = useMemo(() => Boolean(getContactPicker()), []);

  useEffect(() => {
    try {
      if (localStorage.getItem(PERMISSION_KEY) === "1") {
        pickerDeniedRef.current = true;
        const timer = setTimeout(() => setPickerDenied(true), 0);
        return () => clearTimeout(timer);
      }
    } catch {}
    return undefined;
  }, []);

  const loadLocal = useCallback((): boolean => {
    const records = readLocalRecords();
    setContacts(normalizeRows(localRecordsToRows(records)));
    setStatus("ready");
    return records.length > 0;
  }, []);

  const reload = useCallback(async () => {
    try {
      const response = await fetch("/api/contacts", { cache: "no-store" });
      const payload = await response.json().catch(() => null);
      if (!response.ok) {
        // Backend not configured / no synced session → on-device fallback.
        loadLocal();
        return true;
      }
      const rows: ContactRow[] = Array.isArray(payload?.data)
        ? payload.data
        : [];
      setContacts(normalizeRows(rows));
      setStatus("ready");
      return true;
    } catch {
      // Offline: show whatever is stored on this device.
      loadLocal();
      return true;
    }
  }, [loadLocal]);

  useEffect(() => {
    const timer = setTimeout(() => {
      void reload();
    }, 0);
    return () => clearTimeout(timer);
  }, [reload]);

  const importContacts = useCallback(
    async (picked: DeviceContact[]) => {
      const unique = new Map<string, DeviceContact>();
      for (const contact of picked) {
        const phone = contact.phone?.trim();
        if (!phone) continue;
        const digits = normalizeDigits(phone);
        if (digits.length < 8) continue;
        unique.set(digits, {
          name: contact.name?.trim() || null,
          phone,
        });
      }
      const rows = [...unique.values()].slice(0, MAX_LOCAL_CONTACTS);
      if (rows.length === 0) {
        setError("That selection had no usable phone numbers.");
        return false;
      }

      setSyncing(true);
      setError(null);
      setMessage(null);

      let hardError: string | null = null;
      try {
        const response = await fetch("/api/contacts", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ contacts: rows }),
        });
        const payload = await response.json().catch(() => null);
        if (response.ok) {
          const synced = Number(payload?.data?.synced ?? rows.length);
          const registered = Number(payload?.data?.registered ?? 0);
          setMessage(
            `${synced} contact${synced === 1 ? "" : "s"} imported · ${registered} already on Evenly`,
          );
          await reload();
          return true;
        }
        // 401/403/404/503 → no synced session / backend not configured.
        if (![401, 403, 404, 503].includes(response.status)) {
          hardError =
            payload?.error?.message ?? "Could not import those contacts.";
        }
      } catch {
        // Network error / offline → keep the import on this device.
      }
      if (hardError) {
        setError(hardError);
        setSyncing(false);
        return false;
      }

      // Local-only fallback: store hashes, never raw phone numbers.
      try {
        const existing = readLocalRecords();
        const byHash = new Map(existing.map((record) => [record.phoneHash, record]));
        const now = new Date().toISOString();
        for (const row of rows) {
          const digits = normalizeDigits(row.phone ?? "");
          if (digits.length < 8) continue;
          const phoneHash = await localPhoneHash(digits);
          const previous = byHash.get(phoneHash);
          byHash.set(phoneHash, {
            id: previous?.id ?? `local-${phoneHash.slice(0, 12)}`,
            name: row.name?.trim() || previous?.name || "Unknown contact",
            phoneHash,
            phoneLast4: digits.slice(-4),
            createdAt: previous?.createdAt ?? now,
          });
        }
        const next = [...byHash.values()].slice(-MAX_LOCAL_CONTACTS);
        writeLocalRecords(next);
        setContacts(normalizeRows(localRecordsToRows(next)));
        setStatus("ready");
        setMessage(
          `${rows.length} contact${rows.length === 1 ? "" : "s"} imported on this device · sign in with sync to find friends on Evenly`,
        );
        return true;
      } catch {
        setError("Could not save those contacts.");
        return false;
      } finally {
        setSyncing(false);
      }
    },
    [reload],
  );

  const syncDevice = useCallback(async () => {
    if (pickerDeniedRef.current) {
      setError(
        "Contacts access is blocked in this browser. Import a .vcf file instead.",
      );
      return false;
    }
    const picker = getContactPicker();
    if (!picker) {
      setError(
        "This browser can't open your phone's contact list. Import a .vcf file instead.",
      );
      return false;
    }

    setError(null);
    setMessage(null);
    try {
      const selected = await picker.select(["name", "tel"], {
        multiple: true,
      });
      const picked: DeviceContact[] = [];
      for (const entry of selected) {
        const name = entry.name?.[0] ?? null;
        for (const phone of entry.tel ?? []) {
          if (phone?.trim()) picked.push({ name, phone });
        }
      }
      if (picked.length === 0) {
        setError("That selection had no phone numbers, so nothing was saved.");
        return false;
      }
      return await importContacts(picked);
    } catch (err) {
      // The user closing the picker is not an error.
      const name = errorName(err);
      if (name === "AbortError" || name === "InvalidStateError") {
        return false;
      }
      if (name === "NotAllowedError" || name === "SecurityError") {
        pickerDeniedRef.current = true;
        setPickerDenied(true);
        try {
          localStorage.setItem(PERMISSION_KEY, "1");
        } catch {}
        setError(
          "Contacts access was denied. You can import a .vcf file instead.",
        );
        return false;
      }
      setError("We couldn't read those contacts. Please try again.");
      return false;
    }
  }, [importContacts]);

  return {
    contacts,
    status,
    syncing,
    message,
    error,
    canUsePicker,
    pickerDenied,
    syncDevice,
    importContacts,
    reload,
  };
}
