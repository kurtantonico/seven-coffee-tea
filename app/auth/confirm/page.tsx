import { Suspense } from "react";
import { ConfirmClient } from "./ConfirmClient";

export const metadata = { title: "Confirming · Seven Coffee & Tea" };

/** Where the sign-up email's link lands: shows at once, finishes the sign-in on the phone. */
export default function ConfirmPage() {
  return (
    <Suspense fallback={<Waiting />}>
      <ConfirmClient waiting={<Waiting />} />
    </Suspense>
  );
}

function Waiting() {
  return (
    <main className="flex min-h-dvh flex-col items-center justify-center gap-4 px-6 text-center" role="status">
      <span aria-hidden className="h-10 w-10 animate-spin rounded-full border-4 border-ink/10 border-t-ink" />
      <p className="text-lg font-bold">Confirming your email…</p>
    </main>
  );
}
