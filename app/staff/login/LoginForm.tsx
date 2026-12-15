"use client";

import { useActionState } from "react";
import { staffLogin, type LoginState } from "./actions";

export function LoginForm({ notice }: { notice?: string }) {
  const [state, action, pending] = useActionState<LoginState, FormData>(staffLogin, {});
  return (
    <form action={action} className="card flex flex-col gap-4">
      {notice && <p className="rounded-2xl bg-lime p-3 text-sm text-mist">{notice}</p>}
      <div>
        <label className="label" htmlFor="username">Username</label>
        <input id="username" name="username" autoComplete="username" autoCapitalize="none" className="field" required />
      </div>
      <div>
        <label className="label" htmlFor="pin">6-digit PIN</label>
        <input id="pin" name="pin" type="password" inputMode="numeric" pattern="\d{6}" maxLength={6}
          autoComplete="current-password" className="field tracking-[0.5em]" required />
      </div>
      {state.error && <p role="alert" className="text-sm font-medium text-alert">{state.error}</p>}
      <button className="btn-primary" disabled={pending}>{pending ? "Logging in…" : "Log in"}</button>
    </form>
  );
}
