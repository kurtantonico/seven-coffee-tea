import type { StaffOrderItem } from "@/lib/staff-orders";

/** The drinks on an order, big enough to read across the bar. */
export function OrderItems({ items, large }: { items: StaffOrderItem[]; large?: boolean }) {
  return (
    <ul className="flex flex-col gap-1.5">
      {items.map((i, k) => (
        <li key={k} className="flex gap-2">
          <span className={`flex shrink-0 items-center justify-center rounded-lg bg-ink font-bold text-mist ${large ? "h-8 min-w-8 px-1.5 text-base" : "h-6 min-w-6 px-1 text-xs"}`}>{i.qty}×</span>
          <span className="min-w-0">
            <span className={`font-semibold ${large ? "text-lg" : ""}`}>{i.name}</span>
            <span className="text-muted"> · {i.size}</span>
            {i.addons.length > 0 && <span className="block text-sm text-gold">+ {i.addons.join(", ")}</span>}
          </span>
        </li>
      ))}
    </ul>
  );
}
