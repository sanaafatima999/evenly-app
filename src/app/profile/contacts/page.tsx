"use client";

import { useState } from "react";
import ProfileShell from "~/components/profile/ProfileShell";
import { usePayContacts } from "~/lib/use-pay-contacts";
import { parseVcard } from "~/lib/device-contacts";

export default function ContactsPage() {
  const {
    contacts,
    status,
    syncing,
    message,
    error,
    canUsePicker,
    pickerDenied,
    consentGiven,
    grantAndSync,
    syncDevice,
    importContacts,
    reload,
  } = usePayContacts();
  const pickerReady = canUsePicker && !pickerDenied;
  const [filter, setFilter] = useState("");
  const [consentOpen, setConsentOpen] = useState(false);
  const secondaryBtnStyle = {
    background: "transparent",
    color: "#1a1208",
    border: "1px solid rgba(26,18,8,0.14)",
  } as const;

  const filtered = contacts.filter((c) =>
    c.name.toLowerCase().includes(filter.toLowerCase().trim()),
  );

  const handleVcfImport = () => {
    const input = document.createElement("input");
    input.type = "file";
    input.accept = ".vcf,text/vcard";
    input.onchange = async () => {
      const file = input.files?.[0];
      if (!file) return;
      const text = await file.text();
      await importContacts(parseVcard(text));
    };
    input.click();
  };

  return (
    <ProfileShell title="Friends & contacts" backHref="/profile" backLabel="Back to profile">
      <section className="profile-card profile-card--form" aria-labelledby="contacts-title">
        <div className="profile-card-head">
          <div>
            <p className="profile-eyebrow">Find friends</p>
            <h2 id="contacts-title" className="profile-card-title">Contacts on Evenly</h2>
            <p className="profile-card-copy">
              Sync your contacts to see who&apos;s already on Evenly. We only store a secure hash of phone numbers.
            </p>
          </div>
        </div>

        <div style={{ display: "flex", gap: 10, flexWrap: "wrap", marginTop: 8 }}>
          {pickerReady ? (
            <button
              type="button"
              className="profile-save-btn"
              onClick={() => {
                if (consentGiven) void syncDevice();
                else setConsentOpen(true);
              }}
              disabled={syncing}
              aria-expanded={!consentGiven ? consentOpen : undefined}
            >
              {syncing ? "Syncing…" : consentGiven ? "Sync contacts again" : "Sync contacts"}
            </button>
          ) : (
            <button
              type="button"
              className="profile-save-btn"
              onClick={handleVcfImport}
              disabled={syncing}
            >
              {syncing ? "Importing…" : canUsePicker ? "Import .vcf file" : "Sync contacts (.vcf)"}
            </button>
          )}
          {pickerReady && (
            <button type="button" className="profile-save-btn" style={secondaryBtnStyle} onClick={handleVcfImport} disabled={syncing}>
              Import .vcf
            </button>
          )}
          <button type="button" className="profile-save-btn" style={secondaryBtnStyle} onClick={() => void reload()} disabled={syncing}>
            Refresh
          </button>
        </div>

        {pickerReady && !consentGiven && consentOpen && (
          <div
            className="profile-note is-info"
            role="region"
            aria-label="Contacts permission"
            style={{ marginTop: 12 }}
          >
            <p style={{ margin: "0 0 6px", fontWeight: 700 }}>
              Allow Evenly to access your contacts?
            </p>
            <p style={{ margin: "0 0 10px", lineHeight: 1.55 }}>
              Evenly opens your phone&apos;s contact picker so you choose which contacts to share, then finds friends already on Evenly. Phone numbers are hashed before they are stored and never kept raw.
            </p>
            <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
              <button
                type="button"
                className="profile-save-btn"
                onClick={() => {
                  setConsentOpen(false);
                  void grantAndSync();
                }}
                disabled={syncing}
              >
                {syncing ? "Syncing…" : "Allow & sync contacts"}
              </button>
              <button
                type="button"
                className="profile-save-btn"
                style={secondaryBtnStyle}
                onClick={() => setConsentOpen(false)}
                disabled={syncing}
              >
                Not now
              </button>
            </div>
          </div>
        )}

        {!canUsePicker && (
          <p className="profile-note is-info" role="status" style={{ marginTop: 10 }}>
            This browser can&apos;t open your phone&apos;s contact list directly. Export contacts as a .vcf file from your Contacts app and import it above.
          </p>
        )}

        {pickerDenied && (
          <p className="profile-note is-info" role="status" style={{ marginTop: 10 }}>
            Contacts access is blocked in this browser. Allow it in your browser&apos;s site settings to use the phone contact picker, or import a .vcf file above.
          </p>
        )}

        {message && <p className="profile-note profile-note--ok" role="status">{message}</p>}
        {error && <p className="profile-note profile-note--error" role="alert">{error}</p>}

        <label className="profile-field" style={{ marginTop: 14 }}>
          <span className="profile-label">Search contacts</span>
          <input
            className="profile-input"
            type="search"
            placeholder="Search by name"
            value={filter}
            onChange={(e) => setFilter(e.target.value)}
          />
        </label>
      </section>

      <section className="profile-card" aria-label="Contact list">
        {status === "loading" && <p className="profile-card-copy">Loading contacts…</p>}
        {status === "error" && (
          <p className="profile-note profile-note--error" role="alert">
            Could not load contacts. Make sure you&apos;re signed in.
          </p>
        )}
        {status === "ready" && filtered.length === 0 && (
          <div className="profile-empty">
            <p className="profile-card-title" style={{ fontSize: 18 }}>No contacts yet</p>
            <p className="profile-card-copy">
              {contacts.length === 0
                ? "Sync your device contacts to find friends who are already on Evenly."
                : "No contacts match your search."}
            </p>
          </div>
        )}

        {filtered.length > 0 && (
          <ul className="contact-list" style={{ listStyle: "none", padding: 0, margin: 0, display: "flex", flexDirection: "column", gap: 10 }}>
            {filtered.map((c) => (
              <li key={c.key} className="contact-row" style={{ display: "flex", alignItems: "center", gap: 12, padding: "12px 4px", borderBottom: "1px solid rgba(26,18,8,0.06)" }}>
                <div style={{ width: 42, height: 42, borderRadius: 999, background: "#F2DCCB", color: "#1a1208", display: "flex", alignItems: "center", justifyContent: "center", fontWeight: 700, flex: "0 0 auto", overflow: "hidden" }}>
                  {c.avatarUrl ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={c.avatarUrl} alt="" style={{ width: "100%", height: "100%", objectFit: "cover" }} />
                  ) : (
                    c.initials
                  )}
                </div>
                <div style={{ flex: 1, minWidth: 0 }}>
                  <p style={{ margin: 0, fontWeight: 600, color: "#1a1208" }}>{c.name}</p>
                  <p style={{ margin: "2px 0 0", fontSize: 13, color: "#6b5a4a" }}>
                    {c.registered ? "On Evenly" : c.phoneLast4 ? `Not on Evenly · •••• ${c.phoneLast4}` : "Not on Evenly"}
                  </p>
                </div>
                {c.registered ? (
                  <span style={{ fontSize: 12, fontWeight: 600, padding: "6px 10px", borderRadius: 999, background: "#eef7f1", color: "#1f5c3a" }}>
                    On Evenly
                  </span>
                ) : (
                  <button
                    type="button"
                    onClick={async () => {
                      const text = `Join me on Evenly to split expenses easily: ${window.location.origin}`;
                      if (navigator.share) {
                        try { await navigator.share({ title: "Join Evenly", text }); } catch { /* cancelled */ }
                      } else {
                        await navigator.clipboard?.writeText(text).catch(() => undefined);
                      }
                    }}
                    style={{ fontSize: 12, fontWeight: 600, padding: "6px 12px", borderRadius: 999, background: "#fff8ef", color: "#8a5a1a", border: "1px solid rgba(138,90,26,0.2)", cursor: "pointer" }}
                  >
                    Invite
                  </button>
                )}
              </li>
            ))}
          </ul>
        )}
      </section>
    </ProfileShell>
  );
}
