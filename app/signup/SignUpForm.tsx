"use client";

import { useActionState } from "react";
import { signUp, type LoginState } from "@/app/login/actions";

export function SignUpForm() {
  const [state, action, pending] = useActionState<LoginState, FormData>(signUp, {});
  if (state.notice) return <p role="status" className="card text-center text-sm">{state.notice}</p>;
  return (
    <form action={action} className="flex flex-col gap-3">
      <input name="name" aria-label="Full name" placeholder="Full name" autoComplete="name" className="field" required maxLength={80} />
      <input name="email" type="email" aria-label="Email" placeholder="Email" autoComplete="email" className="field" required />
      <input name="password" type="password" aria-label="Password" placeholder="Password (8+ characters)" autoComplete="new-password"
        minLength={8} className="field" required />
      {state.error && <p role="alert" className="text-sm font-medium text-alert">{state.error}</p>}
      <button className="btn-primary" disabled={pending}>{pending ? "Creating…" : "Create account"}</button>
    </form>
  );
}
