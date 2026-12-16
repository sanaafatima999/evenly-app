"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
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
  } | null;
};

export type ContactStatus = "loading" | "ready" | "error";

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

/**
 * Loads the signed-in user's synced contacts and imports new ones from the
 * device. The list is always real data from `/api/contacts`; if nothing has
 * been synced the UI shows an explicit empty state instead of sample people.
 */
export function usePayContacts() {
  const [contacts, setContacts] = useState<PayContact[]>([]);
  const [status, setStatus] = useState<ContactStatus>("loading");
  const [syncing, setSyncing] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const canUsePicker = useMemo(() => Boolean(getContactPicker()), []);

  const reload = useCallback(async () => {
    try {
      const response = await fetch("/api/contacts", { cache: "no-store" });
      const payload = await response.json().catch(() => null);
      if (!response.ok) {
        throw new Error(
          payload?.error?.message ?? "Could not load your contacts.",
        );
      }
      const rows: ContactRow[] = Array.isArray(payload?.data)
        ? payload.data
        : [];
      setContacts(normalizeRows(rows));
      setStatus("ready");
      return true;
    } catch {
      setStatus("error");
      return false;
    }
  }, []);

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
        const digits = phone.replace(/[^\d]/g, "");
        if (digits.length < 8) continue;
        unique.set(digits, {
          name: contact.name?.trim() || null,
          phone,
        });
      }
      const rows = [...unique.values()].slice(0, 2000);
      if (rows.length === 0) {
        setError("That selection had no usable phone numbers.");
        return false;
      }

      setSyncing(true);
      setError(null);
      setMessage(null);
      try {
        const response = await fetch("/api/contacts", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ contacts: rows }),
        });
        const payload = await response.json().catch(() => null);
        if (!response.ok) {
          throw new Error(
            payload?.error?.message ?? "Could not import those contacts.",
          );
        }
        const synced = Number(payload?.data?.synced ?? rows.length);
        const registered = Number(payload?.data?.registered ?? 0);
        setMessage(
          `${synced} contact${synced === 1 ? "" : "s"} imported · ${registered} already on Evenly`,
        );
        await reload();
        return true;
      } catch (err) {
        setError(
          err instanceof Error
            ? err.message
            : "Could not import those contacts.",
        );
        return false;
      } finally {
        setSyncing(false);
      }
    },
    [reload],
  );

  const syncDevice = useCallback(async () => {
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
      if (
        err instanceof DOMException &&
        (err.name === "AbortError" || err.name === "InvalidStateError")
      ) {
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
    syncDevice,
    importContacts,
    reload,
  };
}
