import { describe, expect, it } from "vitest";
import { authErrorMessage, signUpOutcome } from "@/lib/auth-messages";

describe("auth messages", () => {
  it("explains the email rate limit in plain words", () => {
    expect(authErrorMessage("over_email_send_rate_limit", "x")).toBe("We've sent a lot of emails just now. Wait a minute, then try again.");
  });
  it("points existing accounts to sign in", () => {
    expect(authErrorMessage("user_already_exists", "x")).toBe("That email already has an account. Sign in instead.");
  });
  it("explains a failed email send instead of showing the raw error", () => {
    expect(authErrorMessage("unexpected_failure", "Error sending confirmation email"))
      .toBe("We couldn't send the confirmation email just now. Try again in a few minutes, or sign in with Google.");
  });
  it("falls back to the server message", () => {
    expect(authErrorMessage("something_else", "Server said no")).toBe("Server said no");
  });
  it("treats a sign-up with no identities as an existing account (Supabase sends no email then)", () => {
    expect(signUpOutcome({ identities: [] }, false)).toBe("exists");
    expect(signUpOutcome({ identities: [{}] }, false)).toBe("confirm");
    expect(signUpOutcome({ identities: [{}] }, true)).toBe("signed_in");
  });
});

import { parseEmailCode } from "@/lib/auth-messages";
describe("email code", () => {
  it("accepts the 6–8 digit code from the email, ignoring spaces", () => {
    expect(parseEmailCode(" 123 456 ")).toBe("123456");
    expect(parseEmailCode("12345678")).toBe("12345678");
  });
  it("refuses anything else", () => {
    expect(parseEmailCode("12345")).toBeNull();
    expect(parseEmailCode("abc123")).toBeNull();
  });
});
