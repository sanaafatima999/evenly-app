import { getAuthUser, jsonError, jsonOk } from "~/lib/api/helpers";
import { ConfigError } from "~/lib/config-error";
import { extractBillFromImage } from "~/lib/ocr";

const MAX_IMAGE_BYTES = 12 * 1024 * 1024;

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

  return jsonOk({ ...extracted, imagePath: null });
}