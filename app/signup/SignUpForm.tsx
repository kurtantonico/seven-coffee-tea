"use client";

import { useActionState } from "react";
import { signUp, type LoginState } from "@/app/login/actions";
import { PasswordInput } from "@/components/PasswordInput";
import { EmailCode } from "./EmailCode";
import { ResendEmail } from "./ResendEmail";

export function SignUpForm() {
  const [state, action, pending] = useActionState<LoginState, FormData>(signUp, {});
  if (state.notice && state.email) return (
    <div role="status" className="card swap-in flex flex-col gap-2 text-center">
      <p className="font-semibold">Check your email</p>
      <p className="text-sm text-muted">We sent a code to <b className="text-ink">{state.email}</b>. Not there? Look in Spam or Promotions.</p>
      <EmailCode email={state.email} />
      <ResendEmail email={state.email} />
    </div>
  );
  return (
    <form action={action} className="flex flex-col gap-3">
      <input name="name" aria-label="Full name" placeholder="Full name" autoComplete="name" className="field" required maxLength={80} />
      <input name="email" type="email" aria-label="Email" placeholder="Email" autoComplete="email" className="field" required />
      <PasswordInput name="password" aria-label="Password" placeholder="Password (8+ characters)" autoComplete="new-password"
        minLength={8} className="field" required />
      {state.error && <p role="alert" className="text-sm font-medium text-alert">{state.error}</p>}
      <button className="btn-primary" disabled={pending}>{pending ? "Creating…" : "Create account"}</button>
    </form>
  );
}
