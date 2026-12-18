"use client";

/* eslint-disable @next/next/no-img-element */
import { useState, useTransition } from "react";
import { BottomSheet } from "@/components/BottomSheet";
import { CheckIcon, QrIcon } from "@/components/icons";
import { Peso } from "@/components/Peso";
import { Fold } from "@/components/staff/Fold";
import { LiveRefresh } from "@/components/staff/LiveRefresh";
import { Empty, PageTitle } from "@/components/staff/PageTitle";
import { useToast } from "@/components/staff/Toast";
import { haptic } from "@/lib/haptics";
import { decidePayment } from "./actions";

export type PendingProof = {
  id: string; amount: number; reference: string | null; createdAt: string; image: string | null;
  code: string; customer: string; phone: string; total: number; paid: number; fulfilment: string;
};

const TIME = new Intl.DateTimeFormat("en-PH", { timeZone: "Asia/Manila", hour: "numeric", minute: "2-digit" });
const REASONS = ["Amount does not match", "Screenshot is unclear", "Reference number not found"];

/** GCash QR proofs waiting for a cashier: picture, amount, reference; Accept or Reject with a reason. */
export function VerifyClient({ proofs }: { proofs: PendingProof[] }) {
  const [leaving, setLeaving] = useState<string[]>([]);
  const [reject, setReject] = useState<PendingProof | null>(null);
  const [zoom, setZoom] = useState<string | null>(null);
  const toast = useToast();

  const decide = async (p: PendingProof, accept: boolean, reason?: string) => {
    setLeaving((l) => [...l, p.id]);
    const err = await decidePayment(p.id, accept, reason);
    if (err) { setLeaving((l) => l.filter((x) => x !== p.id)); haptic("error"); toast(err, "error"); return false; }
    haptic(accept ? "success" : "tap");
    toast(accept ? `${p.code} accepted — sent to the queue` : `${p.code} rejected — the customer was told why`);
    return true;
  };

  return (
    <div className="section-in">
      <LiveRefresh />
      <PageTitle title="Verify" sub="GCash screenshots from online orders. Check the amount and reference in the shop's GCash app." />
      {proofs.length === 0 && <Empty icon={<QrIcon className="h-9 w-9" />} title="All checked" text="New screenshots appear here by themselves." />}
      <ul className="grid gap-x-4 md:grid-cols-2">
        {proofs.map((p, i) => (
          <li key={p.id}>
            <Fold leaving={leaving.includes(p.id)}>
              <article className="tile-in flex gap-4 rounded-[28px] bg-card p-4" style={{ "--d": `${Math.min(i, 8) * 50}ms` } as React.CSSProperties}>
                <button type="button" onClick={() => p.image && setZoom(p.image)} aria-label={`Open the screenshot for ${p.code}`}
                  className="press h-40 w-28 shrink-0 overflow-hidden rounded-2xl bg-surface">
                  {p.image ? <img src={p.image} alt="" className="h-full w-full object-cover" /> : <span className="text-xs text-muted">No image</span>}
                </button>
                <div className="flex min-w-0 flex-1 flex-col gap-1">
                  <div className="flex items-center justify-between gap-2">
                    <p className="font-bold">{p.code}</p>
                    <span className="text-xs text-muted">{TIME.format(new Date(p.createdAt))}</span>
                  </div>
                  <p className="truncate text-sm">{p.customer} · {p.phone}</p>
                  <p className="text-2xl font-bold"><Peso value={p.amount} /></p>
                  <p className="text-xs text-muted">of <Peso value={p.total - p.paid} /> due · {p.fulfilment}</p>
                  <p className="truncate text-sm">Ref <span className="font-mono font-semibold">{p.reference ?? "—"}</span></p>
                  <div className="mt-auto flex gap-2 pt-2">
                    <button type="button" className="btn-ghost min-h-11 flex-1 bg-mist" onClick={() => setReject(p)}>Reject</button>
                    <button type="button" className="btn min-h-11 flex-1 bg-ink text-mist" onClick={() => decide(p, true)}>
                      <CheckIcon className="mr-1 h-4 w-4" />Accept
                    </button>
                  </div>
                </div>
              </article>
            </Fold>
          </li>
        ))}
      </ul>

      {reject && <RejectSheet proof={reject} onClose={() => setReject(null)} onReject={(r) => decide(reject, false, r)} />}
      {zoom && (
        <BottomSheet title="Screenshot" onClose={() => setZoom(null)}>
          <img src={zoom} alt="GCash payment screenshot" className="mx-auto max-h-[75dvh] w-auto px-4 pb-4" />
        </BottomSheet>
      )}
    </div>
  );
}

function RejectSheet({ proof, onClose, onReject }: { proof: PendingProof; onClose: () => void; onReject: (reason: string) => Promise<boolean> }) {
  const [reason, setReason] = useState("");
  const [pending, start] = useTransition();
  return (
    <BottomSheet title={`Reject ${proof.code}?`} onClose={onClose}
      footer={(close) => (
        <button className="btn-danger w-full" disabled={reason.trim().length < 3 || pending}
          onClick={() => start(async () => { if (await onReject(reason.trim())) close(); })}>
          {pending ? "Rejecting…" : "Reject payment"}
        </button>
      )}>
      <div className="flex flex-col gap-3 px-5 pb-4">
        <p className="text-sm text-muted">The customer sees this reason on their tracking page and can send a new screenshot.</p>
        <div className="flex flex-wrap gap-2">
          {REASONS.map((r) => (
            <button key={r} type="button" onClick={() => setReason(r)} aria-pressed={reason === r}
              className={`chip press rounded-full px-3 py-2 text-sm font-semibold ${reason === r ? "bg-ink text-mist" : "bg-card"}`}>{r}</button>
          ))}
        </div>
        <textarea value={reason} onChange={(e) => setReason(e.target.value)} rows={3} className="field py-3" placeholder="Reason (at least 3 characters)" aria-label="Reason" />
      </div>
    </BottomSheet>
  );
}
