"use client";

import { useActionState } from "react";
import { saveProfile, type ProfileState } from "./actions";

export function ProfileForm({ name, phone, address, next }: { name: string; phone: string; address: string; next?: string }) {
  const [state, action, pending] = useActionState<ProfileState, FormData>(saveProfile, {});
  return (
    <form action={action} className="card flex flex-col gap-3">
      {next && <input type="hidden" name="next" value={next} />}
      <label className="label" htmlFor="name">Name</label>
      <input id="name" name="name" defaultValue={name} autoComplete="name" className="field -mt-2" required maxLength={80} />
      <label className="label" htmlFor="phone">Mobile number</label>
      <input id="phone" name="phone" defaultValue={phone} type="tel" inputMode="tel" autoComplete="tel" placeholder="09XX XXX XXXX"
        pattern="(09|\+639)\d{9}" title="09XXXXXXXXX or +639XXXXXXXXX" className="field -mt-2" />
      <label className="label" htmlFor="address">Delivery address</label>
      <textarea id="address" name="address" defaultValue={address} rows={2} autoComplete="street-address" maxLength={300}
        placeholder="House no., street, barangay, landmark" className="field -mt-2 py-3" />
      {state.error && <p role="alert" className="text-sm font-medium text-alert">{state.error}</p>}
      {state.saved && <p role="status" className="text-sm font-medium text-brand">Saved.</p>}
      <button className="btn-primary" disabled={pending}>{pending ? "Saving…" : next ? "Save and continue" : "Save"}</button>
    </form>
  );
}
