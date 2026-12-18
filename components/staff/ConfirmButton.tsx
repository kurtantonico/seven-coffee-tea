"use client";

import { useState, useTransition } from "react";
import { BottomSheet } from "@/components/BottomSheet";
import { useToast } from "./Toast";

/**
 * Wraps a destructive or stock-changing action in a confirm sheet. With `reason`, a reason
 * of at least `minReason` characters is required and passed to the action.
 */
export function ConfirmButton({ label, title, message, confirmLabel = "Confirm", danger, reason, minReason = 3,
  className = "btn-ghost", action, done }: {
  label: React.ReactNode; title: string; message: React.ReactNode; confirmLabel?: string; danger?: boolean;
  reason?: string; minReason?: number; className?: string;
  action: (reason: string) => Promise<string | null>; done?: string;
}) {
  const [open, setOpen] = useState(false);
  const [text, setText] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();
  const toast = useToast();
  const ok = !reason || text.trim().length >= minReason;
  return (
    <>
      <button type="button" className={className} onClick={() => { setOpen(true); setError(null); }}>{label}</button>
      {open && (
        <BottomSheet title={title} onClose={() => setOpen(false)}
          footer={(close) => (
            <div className="flex gap-2">
              <button type="button" className="btn-ghost flex-1" onClick={close}>Back</button>
              <button type="button" disabled={!ok || pending} className={`${danger ? "btn-danger" : "btn-accent"} flex-1`}
                onClick={() => start(async () => {
                  const err = await action(text.trim());
                  if (err) { setError(err); return; }
                  if (done) toast(done);
                  close();
                })}>
                {pending ? "Saving…" : confirmLabel}
              </button>
            </div>
          )}>
          <div className="flex flex-col gap-3 px-5 pb-4">
            <div className="text-sm text-muted">{message}</div>
            {reason && (
              <label className="block">
                <span className="label">{reason}</span>
                <textarea value={text} onChange={(e) => setText(e.target.value)} rows={3} autoFocus
                  className="field py-3" placeholder={`At least ${minReason} characters`} />
              </label>
            )}
            {error && <p role="alert" className="text-sm font-medium text-alert">{error}</p>}
          </div>
        </BottomSheet>
      )}
    </>
  );
}
