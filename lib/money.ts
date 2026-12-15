const pesoFormat = new Intl.NumberFormat("en-PH", {
  style: "currency",
  currency: "PHP",
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

/** Format whole centavos as a peso string, e.g. 123450 → "₱1,234.50". */
export function formatPeso(centavos: number): string {
  return pesoFormat.format(centavos / 100);
}

/** Parse a peso amount typed by a person ("49.50") into whole centavos (4950). */
export function pesosToCentavos(input: string): number {
  const match = /^(\d+)(?:\.(\d{1,2}))?$/.exec(input.trim());
  if (!match) throw new Error("Enter an amount like 120 or 49.50.");
  const whole = Number(match[1]);
  const fraction = Number((match[2] ?? "").padEnd(2, "0"));
  return whole * 100 + fraction;
}
