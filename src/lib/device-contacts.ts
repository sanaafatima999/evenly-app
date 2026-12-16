/**
 * Real device contacts, no dummy data.
 *
 * Two browser-supported paths exist:
 *  - Android Chrome exposes the Contact Picker API (`navigator.contacts`).
 *  - Every other browser can import an exported `.vcf` file.
 *
 * Evenly never keeps raw phone numbers: the server HMACs them before storage.
 */

export interface DeviceContact {
  name: string | null;
  phone: string;
}

interface ContactsManagerLike {
  select(
    properties: string[],
    options?: { multiple?: boolean },
  ): Promise<Record<string, string[]>[]>;
  getProperties?: () => Promise<string[]>;
}

export function getContactPicker(): ContactsManagerLike | null {
  if (typeof navigator === "undefined") return null;
  const manager = (navigator as Navigator & { contacts?: ContactsManagerLike })
    .contacts;
  return manager && typeof manager.select === "function" ? manager : null;
}

/** Extract `FN`/`N` and every valid `TEL` from a vCard file. */
export function parseVcard(text: string): DeviceContact[] {
  const lines = text
    .replace(/\r\n/g, "\n")
    .replace(/\n[ \t]/g, "")
    .split("\n");

  const contacts: DeviceContact[] = [];
  let name: string | null = null;
  let phones: string[] = [];

  const flush = () => {
    for (const phone of phones) contacts.push({ name, phone });
    name = null;
    phones = [];
  };

  for (const raw of lines) {
    const line = raw.trim();
    if (!line) continue;
    const upper = line.toUpperCase();

    if (upper === "BEGIN:VCARD") {
      name = null;
      phones = [];
      continue;
    }
    if (upper === "END:VCARD") {
      flush();
      continue;
    }

    const colon = line.indexOf(":");
    if (colon < 0) continue;

    const key = line.slice(0, colon);
    const value = line.slice(colon + 1).trim();
    const bareKey =
      key.split(";")[0]?.split(".").pop()?.toUpperCase() ?? "";

    if (bareKey === "FN" && value) {
      name = value;
    } else if (bareKey === "N" && !name) {
      const [family, given] = value.split(";");
      const combined = [given, family].filter(Boolean).join(" ").trim();
      if (combined) name = combined;
    } else if (bareKey === "TEL" && value) {
      const phone = value.replace(/[^\d+]/g, "");
      if (phone.replace(/\D/g, "").length >= 8) phones.push(phone);
    }
  }

  // Tolerate files that are missing the final END:VCARD.
  flush();

  const unique = new Map<string, DeviceContact>();
  for (const contact of contacts) {
    unique.set(contact.phone.replace(/[^\d]/g, "").slice(-10), contact);
  }
  return [...unique.values()];
}
