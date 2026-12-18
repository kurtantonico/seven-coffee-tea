"use client";

import { useActionState } from "react";
import { verifyEmailCode, type LoginState } from "@/app/login/actions";

/** Type the code from the email instead of opening its link (works on any phone or computer). */
export function EmailCode({ email, next = "/account" }: { email: string; next?: string }) {
  const [state, action, pending] = useActionState<LoginState, FormData>(verifyEmailCode, {});
  return (
    <form action={action} className="flex flex-col gap-2">
      <input type="hidden" name="email" value={email} />
      <input type="hidden" name="next" value={next} />
      <input name="code" inputMode="numeric" autoComplete="one-time-code" pattern="[0-9 ]{6,10}" maxLength={10} required
        aria-label="Code from the email" placeholder="Code from the email"
        className="field text-center text-xl font-bold tracking-[0.4em] placeholder:text-base placeholder:font-normal placeholder:tracking-normal" />
      {state.error && <p role="alert" className="text-sm text-alert">{state.error}</p>}
      <button className="btn-primary" disabled={pending}>{pending ? "Checking…" : "Confirm"}</button>
    </form>
  );
}
