export const IMAGE_TYPES = ["image/jpeg", "image/png", "image/webp"];
export const MAX_IMAGE_BYTES = 5 * 1024 * 1024;

/** Checks a proof-of-payment (or menu) image. Returns an error message or null. */
export function validateProofFile(f: { type: string; size: number } | null): string | null {
  if (!f || f.size === 0) return "Please attach a screenshot of your GCash payment.";
  if (!IMAGE_TYPES.includes(f.type)) return "Upload a JPG, PNG or WEBP image.";
  if (f.size > MAX_IMAGE_BYTES) return "The image must be 5 MB or smaller.";
  return null;
}

export function imageExtension(type: string): string {
  return { "image/jpeg": "jpg", "image/png": "png", "image/webp": "webp" }[type] ?? "bin";
}
