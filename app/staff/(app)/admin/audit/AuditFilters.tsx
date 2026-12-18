"use client";

import { usePathname, useRouter } from "next/navigation";

export function AuditFilters({ from, to, who, people }: { from: string; to: string; who: string; people: string[] }) {
  const router = useRouter();
  const path = usePathname();
  const go = (next: Partial<{ from: string; to: string; who: string }>) => {
    const v = { from, to, who, ...next };
    const p = new URLSearchParams({ from: v.from, to: v.to });
    if (v.who) p.set("who", v.who);
    router.replace(`${path}?${p}`);
  };
  return (
    <div className="flex flex-wrap gap-2">
      <label className="flex items-center gap-2 rounded-full field-shell px-4"><span className="text-sm text-muted">From</span>
        <input type="date" value={from} max={to} onChange={(e) => e.target.value && go({ from: e.target.value })} className="h-11 bg-transparent text-sm font-semibold outline-none" /></label>
      <label className="flex items-center gap-2 rounded-full field-shell px-4"><span className="text-sm text-muted">To</span>
        <input type="date" value={to} min={from} onChange={(e) => e.target.value && go({ to: e.target.value })} className="h-11 bg-transparent text-sm font-semibold outline-none" /></label>
      <select value={who} onChange={(e) => go({ who: e.target.value })} aria-label="Who" className="h-11 rounded-full field-shell px-4 text-sm font-semibold outline-none">
        <option value="">Everyone</option>
        {people.map((p) => <option key={p} value={p}>{p}</option>)}
      </select>
    </div>
  );
}
