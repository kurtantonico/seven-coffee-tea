import { formatPeso } from "@/lib/money";

export function Peso({ value, className }: { value: number; className?: string }) {
  return <span className={`tabular-nums ${className ?? ""}`}>{formatPeso(value)}</span>;
}
