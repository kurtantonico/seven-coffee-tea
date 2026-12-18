"use client";

import { useState, useTransition } from "react";
import { BottomSheet } from "@/components/BottomSheet";
import { PlusIcon } from "@/components/icons";
import { PageTitle } from "@/components/staff/PageTitle";
import { useToast } from "@/components/staff/Toast";
import type { Role } from "@/lib/types";
import { createStaffAccount, resetPin, updateStaff } from "./actions";

export type StaffRow = { id: string; username: string; displayName: string; role: Role; active: boolean };
const ROLES: Role[] = ["cashier", "barista", "admin"];
const TONE: Record<Role, string> = { admin: "bg-lavender", cashier: "bg-peach", barista: "bg-mint" };

/** Staff accounts: add someone, change their role, reset a PIN, or switch them off (never deleted). */
export function StaffClient({ rows, me }: { rows: StaffRow[]; me: string }) {
  const [sheet, setSheet] = useState<{ kind: "new" } | { kind: "edit"; r: StaffRow } | null>(null);
  return (
    <div className="section-in">
      <PageTitle title="Staff" sub="Each person signs in with their username and a 6-digit PIN. Accounts are switched off, never deleted.">
        <button className="btn-accent min-h-11" onClick={() => setSheet({ kind: "new" })}><PlusIcon className="mr-1 h-4 w-4" />Add staff</button>
      </PageTitle>
      <ul className="grid gap-3 md:grid-cols-2">
        {rows.map((r, i) => (
          <li key={r.id} className="tile-in" style={{ "--d": `${Math.min(i, 12) * 35}ms` } as React.CSSProperties}>
            <button onClick={() => setSheet({ kind: "edit", r })}
              className={`press flex w-full items-center gap-3 rounded-[24px] bg-card p-4 text-left transition-opacity duration-300 ${r.active ? "" : "opacity-55"}`}>
              <span className={`display flex h-12 w-12 shrink-0 items-center justify-center rounded-full text-lg ${TONE[r.role]}`}>{r.displayName[0]?.toUpperCase()}</span>
              <span className="min-w-0 flex-1">
                <span className="block truncate font-semibold">{r.displayName}{r.id === me && <span className="text-muted"> (you)</span>}</span>
                <span className="block truncate text-sm text-muted">@{r.username}</span>
              </span>
              <span className="rounded-full bg-mist px-3 py-1 text-xs font-semibold capitalize">{r.active ? r.role : "Off"}</span>
            </button>
          </li>
        ))}
      </ul>
      {sheet?.kind === "new" && <NewSheet onClose={() => setSheet(null)} />}
      {sheet?.kind === "edit" && <EditSheet r={sheet.r} self={sheet.r.id === me} onClose={() => setSheet(null)} />}
    </div>
  );
}

function RolePicker({ role, setRole, disabled }: { role: Role; setRole: (r: Role) => void; disabled?: boolean }) {
  return (
    <div className="grid grid-cols-3 gap-2">
      {ROLES.map((r) => (
        <button key={r} type="button" disabled={disabled} aria-pressed={role === r} onClick={() => setRole(r)}
          className={`chip press min-h-12 rounded-2xl text-sm font-semibold capitalize disabled:opacity-40 ${role === r ? "bg-ink text-mist" : "bg-card"}`}>{r}</button>
      ))}
    </div>
  );
}

const pinInput = (v: string, set: (s: string) => void, label = "6-digit PIN") => (
  <label><span className="label">{label}</span>
    <input value={v} onChange={(e) => set(e.target.value.replace(/\D/g, "").slice(0, 6))} inputMode="numeric" autoComplete="new-password"
      className="field font-mono text-lg tracking-[0.4em]" placeholder="••••••" /></label>
);

function NewSheet({ onClose }: { onClose: () => void }) {
  const [f, setF] = useState({ displayName: "", username: "", role: "cashier" as Role, pin: "" });
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();
  const toast = useToast();
  return (
    <BottomSheet title="Add staff" onClose={onClose}
      footer={(close) => (
        <button className="btn-primary w-full" disabled={pending || f.pin.length !== 6} onClick={() => start(async () => {
          const err = await createStaffAccount(f);
          if (err) { setError(err); return; }
          toast(`${f.displayName} can now sign in as ${f.username.toLowerCase()}`); close();
        })}>{pending ? "Creating…" : "Create account"}</button>
      )}>
      <div className="flex flex-col gap-3 px-5 pb-4">
        <label><span className="label">Name</span><input value={f.displayName} onChange={(e) => setF({ ...f, displayName: e.target.value })} className="field" /></label>
        <label><span className="label">Username</span><input value={f.username} onChange={(e) => setF({ ...f, username: e.target.value.toLowerCase().replace(/\s/g, "") })} autoCapitalize="none" className="field" placeholder="ana" /></label>
        <div><span className="label">Role</span><RolePicker role={f.role} setRole={(role) => setF({ ...f, role })} /></div>
        {pinInput(f.pin, (pin) => setF({ ...f, pin }))}
        <p className="text-xs text-muted">Give the PIN to the person privately. It is never shown again.</p>
        {error && <p role="alert" className="text-sm font-medium text-alert">{error}</p>}
      </div>
    </BottomSheet>
  );
}

function EditSheet({ r, self, onClose }: { r: StaffRow; self: boolean; onClose: () => void }) {
  const [name, setName] = useState(r.displayName);
  const [role, setRole] = useState(r.role);
  const [pin, setPin] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();
  const toast = useToast();
  const save = (active: boolean, msg: string, close: () => void) => start(async () => {
    const err = await updateStaff({ id: r.id, username: r.username, displayName: name, role, active });
    if (err) { setError(err); return; }
    toast(msg); close();
  });
  return (
    <BottomSheet title={r.displayName} onClose={onClose}
      footer={(close) => (
        <div className="flex gap-2">
          {!self && (r.active
            ? <button className="btn-danger flex-1" disabled={pending} onClick={() => save(false, `${r.displayName} is switched off`, close)}>Switch off</button>
            : <button className="btn-ghost flex-1" disabled={pending} onClick={() => save(true, `${r.displayName} is back on`, close)}>Switch on</button>)}
          <button className="btn-accent flex-1" disabled={pending} onClick={() => save(r.active, "Saved", close)}>Save</button>
        </div>
      )}>
      <div className="flex flex-col gap-3 px-5 pb-4">
        <p className="text-sm text-muted">@{r.username}{!r.active && " · switched off"}</p>
        <label><span className="label">Name</span><input value={name} onChange={(e) => setName(e.target.value)} className="field" /></label>
        <div><span className="label">Role</span><RolePicker role={role} setRole={setRole} disabled={self} /></div>
        <div className="rounded-2xl bg-card p-3">
          {pinInput(pin, setPin, "New PIN")}
          <button type="button" className="btn mt-2 w-full bg-mist" disabled={pending || pin.length !== 6} onClick={() => start(async () => {
            const err = await resetPin(r.id, pin);
            if (err) { setError(err); return; }
            setPin(""); toast(`PIN changed for ${r.displayName}`);
          })}>Change PIN</button>
        </div>
        {error && <p role="alert" className="text-sm font-medium text-alert">{error}</p>}
      </div>
    </BottomSheet>
  );
}
