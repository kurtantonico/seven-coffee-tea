import Link from "next/link";
import { ReceiptIcon } from "@/components/icons";

export const metadata = { title: "Your orders · Seven Coffee & Tea" };

/** Shown by the Orders tab before this phone has placed an order. */
export default function OrdersPage() {
  return (
    <div className="flex min-h-[70vh] flex-col items-center justify-center gap-4 text-center">
      <span className="flex h-20 w-20 items-center justify-center rounded-full bg-card text-brand"><ReceiptIcon className="h-9 w-9" /></span>
      <h1 className="text-4xl">No orders yet</h1>
      <p className="max-w-xs text-muted">When you place an order, you can follow it here, from Received to Ready.</p>
      <Link href="/" className="btn-primary mt-2 w-full max-w-xs">Browse the menu</Link>
    </div>
  );
}
