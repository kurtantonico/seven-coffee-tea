import { Peso } from "@/components/Peso";

/** A pastel figure tile for reports and the stock page. */
export function Stat({ label, value, peso, tone = "bg-card", sub, delay = 0 }: {
  label: string; value: number | string; peso?: boolean; tone?: string; sub?: React.ReactNode; delay?: number;
}) {
  return (
    <div className={`tile-in rounded-[24px] p-4 ${tone}`} style={{ "--d": `${delay}ms` } as React.CSSProperties}>
      <p className="text-sm font-medium text-ink/70">{label}</p>
      <p className="mt-1 text-2xl font-bold tabular-nums sm:text-3xl">{peso && typeof value === "number" ? <Peso value={value} /> : value}</p>
      {sub && <p className="mt-1 text-xs text-ink/60">{sub}</p>}
    </div>
  );
}
