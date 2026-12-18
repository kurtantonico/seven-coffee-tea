"use client";

import { useActionState, useEffect, useState } from "react";
import { resendConfirmation, type LoginState } from "@/app/login/actions";

/** "Resend email", with a 60 s wait between sends (Supabase refuses faster resends). */
export function ResendEmail({ email }: { email: string }) {
  const [state, action, pending] = useActionState<LoginState, FormData>(resendConfirmation, {});
  const [wait, setWait] = useState(60);
  useEffect(() => {
    if (wait <= 0) return;
    const t = setTimeout(() => setWait((w) => w - 1), 1000);
    return () => clearTimeout(t);
  }, [wait]);
  useEffect(() => { if (state.notice === "resent") queueMicrotask(() => setWait(60)); }, [state]);
  return (
    <form action={action} className="flex flex-col items-center gap-1">
      <input type="hidden" name="email" value={email} />
      <button className="btn-ghost min-h-11 px-4 text-sm" disabled={pending || wait > 0}>
        {pending ? "Sending…" : wait > 0 ? `Resend email in ${wait}s` : "Resend email"}
      </button>
      {state.notice === "resent" && <p role="status" className="text-xs text-leaf">Sent again.</p>}
      {state.error && <p role="alert" className="text-xs text-alert">{state.error}</p>}
    </form>
  );
}
