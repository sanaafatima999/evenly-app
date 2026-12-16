import { getAuthUser, jsonError, jsonOk, notConfigured } from "~/lib/api/helpers";
import { ConfigError } from "~/lib/config-error";
import { extractBillFromImage } from "~/lib/ocr";
import { getAdminClient } from "~/lib/supabase/admin";
import { isSupabaseAdminConfigured } from "~/lib/supabase/config";

const MAX_IMAGE_BYTES = 12 * 1024 * 1024;

function safeFilename(name: string): string {
  return name.replace(/[^a-zA-Z0-9._-]/g, "_").slice(-80) || "bill.jpg";
}

// POST /api/bills/scan — upload a bill photo, return OCR'd + structured data.
// Nothing is persisted except the optional image; the user reviews and edits
// the extraction before a bill is created.
export async function POST(request: Request) {
  const auth = await getAuthUser();
  if (auth.error) return auth.error;

  let form: FormData;
  try {
    form = await request.formData();
  } catch {
    return jsonError("Expected multipart/form-data with an image field.");
  }

  const file = form.get("image");
  if (!(file instanceof File)) {
    return jsonError("An image file is required.", 400, "image_required");
  }
  if (file.size === 0) {
    return jsonError("That image is empty.", 400, "image_empty");
  }
  if (file.size > MAX_IMAGE_BYTES) {
    return jsonError("Image is too large. Max 12 MB.", 413, "image_too_large");
  }
  if (!file.type.startsWith("image/")) {
    return jsonError("Only image files can be scanned.", 415, "invalid_type");
  }

  let extracted;
  try {
    extracted = await extractBillFromImage(file, file.name || "bill.jpg");
  } catch (err) {
    if (err instanceof ConfigError) {
      // Fallback: allow manual entry when AI/OCR is not configured.
      if (err.code === "not_configured" || err.status === 503) {
        extracted = {
          merchantName: null,
          purchaseDate: new Date().toISOString().slice(0, 10),
          currency: "INR",
          subtotalMinor: null,
          taxMinor: null,
          tipMinor: null,
          totalMinor: 0,
          items: [],
          rawText: "",
          warnings: ["AI scan is not configured on the server. Enter the bill details manually."],
        };
      } else {
        return jsonError(err.message, err.status, err.code);
      }
    } else {
      return jsonError(
        err instanceof Error ? err.message : "Could not read this bill.",
        422,
        "ocr_failed",
      );
    }
  }

  // Persist the original image so the expense detail page can show it. This is
  // best-effort: a scan result is still useful if storage is unavailable.
  let imagePath: string | null = null;
  if (isSupabaseAdminConfigured()) {
    try {
      const db = getAdminClient();
      const bytes = Buffer.from(await file.arrayBuffer());
      const path = `${auth.user.id}/${Date.now()}-${safeFilename(file.name || "bill.jpg")}`;
      const { error } = await db.storage.from("bills").upload(path, bytes, {
        contentType: file.type || "image/jpeg",
        upsert: false,
      });
      if (error) {
        console.warn(`[evenly][bills] image upload skipped: ${error.message}`);
      } else {
        imagePath = path;
      }
    } catch (err) {
      console.warn(
        `[evenly][bills] image upload failed: ${
          err instanceof Error ? err.message : "unknown error"
        }`,
      );
    }
  }

  return jsonOk({ ...extracted, imagePath });
}
