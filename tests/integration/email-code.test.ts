import { afterAll, describe, expect, it } from "vitest";
import { admin as adminClient, anon } from "./helpers";

const admin = adminClient();
const email = `test-code-${Date.now()}@staff-test.invalid`;
let userId: string | undefined;

afterAll(async () => { if (userId) await admin.auth.admin.deleteUser(userId); });

describe("confirming a new account with the email code", () => {
  it("the code from the sign-up email confirms the account and signs in", async () => {
    const { data, error } = await admin.auth.admin.generateLink({ type: "signup", email, password: "CodePass123!" });
    expect(error).toBeNull();
    userId = data.user?.id;
    const browser = anon();
    const { data: v, error: e2 } = await browser.auth.verifyOtp({ email, token: data.properties!.email_otp, type: "email" });
    expect(e2).toBeNull();
    expect(v.session).toBeTruthy();
    expect(v.user?.email_confirmed_at).toBeTruthy();
  });

  it("a wrong code is refused", async () => {
    const browser = anon();
    const { error } = await browser.auth.verifyOtp({ email, token: "000000", type: "email" });
    expect(error).toBeTruthy();
  });
});
