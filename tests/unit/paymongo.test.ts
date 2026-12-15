import { createHmac } from "node:crypto";
import { afterEach, describe, expect, it } from "vitest";
import { gatewayEnabled, verifySignature } from "@/lib/paymongo";

const secret = "whsk_test_x";
function header(body: string, t = "1700000000") {
  const te = createHmac("sha256", secret).update(`${t}.${body}`).digest("hex");
  return `t=${t},te=${te},li=`;
}

describe("verifySignature", () => {
  const body = JSON.stringify({ data: { attributes: { type: "checkout_session.payment.paid" } } });
  it("accepts a correctly signed body", () => {
    expect(verifySignature(body, header(body), secret)).toBe(true);
  });
  it("rejects a body changed by one character", () => {
    expect(verifySignature(body.replace("paid", "pain"), header(body), secret)).toBe(false);
  });
  it("rejects a malformed header", () => {
    expect(verifySignature(body, "garbage", secret)).toBe(false);
  });
});

describe("gatewayEnabled", () => {
  const original = process.env.PAYMONGO_SECRET_KEY;
  afterEach(() => { process.env.PAYMONGO_SECRET_KEY = original; });
  it("refuses live and empty keys", () => {
    process.env.PAYMONGO_SECRET_KEY = "sk_live_abc";
    expect(gatewayEnabled()).toBe(false);
    process.env.PAYMONGO_SECRET_KEY = "";
    expect(gatewayEnabled()).toBe(false);
  });
  it("accepts test keys", () => {
    process.env.PAYMONGO_SECRET_KEY = "sk_test_abc";
    expect(gatewayEnabled()).toBe(true);
  });
});
