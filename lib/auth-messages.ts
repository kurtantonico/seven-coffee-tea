/** Friendly text for Supabase Auth errors on sign-up, sign-in and resend. */
const MESSAGES: Record<string, string> = {
  over_email_send_rate_limit: "We've sent a lot of emails just now. Wait a minute, then try again.",
  over_request_rate_limit: "Too many tries. Wait a minute, then try again.",
  user_already_exists: "That email already has an account. Sign in instead.",
  email_exists: "That email already has an account. Sign in instead.",
  email_address_invalid: "That email address can't receive mail. Check it and try again.",
  email_address_not_authorized: "We can't send email to that address yet. Try another email or sign in with Google.",
  otp_expired: "That code has expired or is wrong. Tap Resend email for a new one.",
  weak_password: "Choose a stronger password (8+ characters, not a common one).",
};

const SEND_FAILED = "We couldn't send the confirmation email just now. Try again in a few minutes, or sign in with Google.";

export function authErrorMessage(code: string | undefined, fallback: string): string {
  if (/error sending .*email/i.test(fallback)) return SEND_FAILED;
  return (code && MESSAGES[code]) || fallback;
}

/**
 * Supabase hides whether an email is taken: signing up again returns a user with no identities
 * and sends no email. Tell the person to sign in instead of waiting for a mail that never comes.
 */
export function signUpOutcome(user: { identities?: unknown[] | null } | null, hasSession: boolean): "exists" | "confirm" | "signed_in" {
  if (hasSession) return "signed_in";
  if (user && Array.isArray(user.identities) && user.identities.length === 0) return "exists";
  return "confirm";
}

/** The code in the confirmation email (Supabase sends 6 to 8 digits). */
export function parseEmailCode(raw: string): string | null {
  const code = raw.replace(/\s+/g, "");
  return /^\d{6,8}$/.test(code) ? code : null;
}
