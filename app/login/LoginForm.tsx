"use client";

import { useActionState } from "react";
import { EmailCode } from "@/app/signup/EmailCode";
import { PasswordInput } from "@/components/PasswordInput";
import { ResendEmail } from "@/app/signup/ResendEmail";
import { signIn, type LoginState } from "./actions";

/** One form for everyone: email + password (customers) or username + PIN (shop accounts). */
export function LoginForm({ notice, next }: { notice?: string; next: string }) {
  const [state, action, pending] = useActionState<LoginState, FormData>(signIn, {});
  return (
    <>
    <form action={action} className="flex flex-col gap-3">
      <input type="hidden" name="next" value={next} />
      {notice && <p className="rounded-2xl bg-peach p-3 text-sm text-ink">{notice}</p>}
      <input name="identifier" aria-label="Email or username" placeholder="Email or username" autoComplete="username"
        autoCapitalize="none" spellCheck={false} className="field" required />
      <PasswordInput name="secret" aria-label="Password" placeholder="Password" autoComplete="current-password"
        className="field" required />
      {state.error && <p role="alert" className="text-sm font-medium text-alert">{state.error}</p>}
      <button className="btn-primary" disabled={pending}>{pending ? "Signing in…" : "Sign in"}</button>
    </form>
    {state.email && <div key={state.email} className="flex flex-col gap-2"><EmailCode email={state.email} next={next} /><ResendEmail email={state.email} /></div>}
    </>
  );
}
