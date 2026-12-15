import { describe, expect, it } from "vitest";
import { validateProofFile } from "@/lib/proof";

describe("validateProofFile", () => {
  it("requires a file", () => {
    expect(validateProofFile(null)).toBe("Please attach a screenshot of your GCash payment.");
    expect(validateProofFile({ type: "image/png", size: 0 })).toBe("Please attach a screenshot of your GCash payment.");
  });
  it("accepts only JPG, PNG or WEBP", () => {
    expect(validateProofFile({ type: "application/pdf", size: 1000 })).toBe("Upload a JPG, PNG or WEBP image.");
  });
  it("limits the size to 5 MB", () => {
    expect(validateProofFile({ type: "image/png", size: 5 * 1024 * 1024 + 1 })).toBe("The image must be 5 MB or smaller.");
    expect(validateProofFile({ type: "image/png", size: 5 * 1024 * 1024 })).toBeNull();
  });
  it("accepts a normal screenshot", () => {
    expect(validateProofFile({ type: "image/jpeg", size: 200000 })).toBeNull();
  });
});
