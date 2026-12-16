"use client";

import { useCallback, useState } from "react";
import { getContactPicker, parseVcard, type DeviceContact } from "~/lib/device-contacts";

export interface ContactPermissionState {
  requesting: boolean;
  granted: boolean | null;
  error: string | null;
  message: string | null;
}

/**
 * Contact permission / sync step used during onboarding.
 * Uses the browser Contact Picker API (Android Chrome) when available,
 * otherwise falls back to importing a .vcf contacts export.
 * Contacts are sent to /api/contacts which normalizes, hashes, and matches
 * them server-side (raw numbers are never stored).
 */
export default function ContactPermissionScreen({
  onAllow,
  onMaybeLater,
}: {
  onAllow: () => void;
  onMaybeLater: () => void;
}) {
  const [state, setState] = useState<ContactPermissionState>({
    requesting: false,
    granted: null,
    error: null,
    message: null,
  });

  const canUsePicker =
    typeof navigator !== "undefined" &&
    Boolean(getContactPicker());

  const importContacts = useCallback(async (picked: DeviceContact[]) => {
    const unique = new Map<string, DeviceContact>();
    for (const contact of picked) {
      const phone = contact.phone?.trim();
      if (!phone) continue;
      const digits = phone.replace(/[^\d]/g, "");
      if (digits.length < 8) continue;
      unique.set(digits, { name: contact.name?.trim() || null, phone });
    }
    const rows = [...unique.values()].slice(0, 2000);
    if (rows.length === 0) {
      setState((s) => ({ ...s, requesting: false, error: "No usable phone numbers were found." }));
      return;
    }

    setState((s) => ({ ...s, requesting: true, error: null, message: null }));
    try {
      const response = await fetch("/api/contacts", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ contacts: rows }),
      });
      const payload = await response.json().catch(() => null);
      if (!response.ok) {
        throw new Error(payload?.error?.message ?? "Could not sync contacts.");
      }
      const synced = Number(payload?.data?.synced ?? rows.length);
      const registered = Number(payload?.data?.registered ?? 0);
      setState({
        requesting: false,
        granted: true,
        error: null,
        message: `${synced} contact${synced === 1 ? "" : "s"} synced · ${registered} already on Evenly`,
      });
      // Give the user a moment to see the result, then continue.
      setTimeout(() => onAllow(), 900);
    } catch (err) {
      setState({
        requesting: false,
        granted: null,
        error: err instanceof Error ? err.message : "Could not sync contacts. Please try again.",
        message: null,
      });
    }
  }, [onAllow]);

  const handleAllowClick = useCallback(async () => {
    const picker = getContactPicker();
    if (!picker) {
      // Fallback: trigger vCard file picker
      const input = document.createElement("input");
      input.type = "file";
      input.accept = ".vcf,text/vcard";
      input.onchange = async () => {
        const file = input.files?.[0];
        if (!file) return;
        setState((s) => ({ ...s, requesting: true, error: null, message: null }));
        try {
          const text = await file.text();
          const contacts = parseVcard(text);
          await importContacts(contacts);
        } catch {
          setState((s) => ({ ...s, requesting: false, error: "Could not read that contacts file." }));
        }
      };
      input.click();
      return;
    }

    setState((s) => ({ ...s, requesting: true, error: null, message: null }));
    try {
      const selected = await picker.select(["name", "tel"], { multiple: true });
      const picked: DeviceContact[] = [];
      for (const entry of selected) {
        const name = (entry.name?.[0] as string | undefined) ?? null;
        for (const phone of (entry.tel as string[] | undefined) ?? []) {
          if (phone?.trim()) picked.push({ name, phone });
        }
      }
      if (picked.length === 0) {
        setState((s) => ({ ...s, requesting: false, error: "No phone numbers were selected." }));
        return;
      }
      await importContacts(picked);
    } catch (err) {
      // User closing the picker is not an error.
      if (err instanceof DOMException && (err.name === "AbortError" || err.name === "InvalidStateError")) {
        setState((s) => ({ ...s, requesting: false }));
        return;
      }
      setState((s) => ({ ...s, requesting: false, error: "Could not read contacts. Please try again." }));
    }
  }, [importContacts]);

  return (
    <div className="contact-permission-screen">
      <div className="contact-permission-content">
        <div className="contact-permission-header">
          <h2 className="contact-permission-title">Find your friends on Evenly</h2>
          <p className="contact-permission-desc">
            Allow contact access to find your friends and split expenses easily.
          </p>
        </div>

        {state.granted === true && state.message && (
          <div className="contact-permission-status success" role="status">
            <p>{state.message}</p>
          </div>
        )}

        {state.requesting && (
          <div className="contact-permission-status loading" role="status" aria-live="polite">
            <p>Syncing your contacts…</p>
          </div>
        )}

        {state.error && (
          <div className="contact-permission-status error" role="alert">
            <p>{state.error}</p>
          </div>
        )}

        <div className="contact-permission-actions">
          <button
            className="contact-permission-btn primary"
            onClick={handleAllowClick}
            disabled={state.requesting}
            type="button"
          >
            {state.requesting ? "Syncing…" : canUsePicker ? "Allow Contacts" : "Import Contacts (.vcf)"}
          </button>
          <button
            className="contact-permission-btn secondary"
            onClick={onMaybeLater}
            disabled={state.requesting}
            type="button"
          >
            Maybe Later
          </button>
        </div>

        {!canUsePicker && !state.requesting && !state.granted && !state.error && (
          <p className="contact-permission-fallback">
            Your browser doesn&apos;t support the contact picker. Export contacts as a <kbd>.vcf</kbd> file
            (Contacts app → Export) and import it here. You can also skip and do this later from Settings.
          </p>
        )}

        <p className="contact-permission-privacy">
          Evenly only stores a secure hash of phone numbers to find matches. Your full address book is never saved.
        </p>
      </div>
    </div>
  );
}
