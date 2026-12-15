/* eslint-disable @next/next/no-img-element */
const TINT: Record<string, string> = { Coffee: "from-[#1b2b52] to-ink", "Milk tea": "from-brand to-[#1b2b52]", Frappe: "from-[#9ad0ff] to-brand" };

export function DrinkImage({ src, name, category, className }: { src: string | null; name: string; category?: string; className?: string }) {
  if (src) return <img src={src} alt={name} className={`object-cover ${className ?? ""}`} />;
  return (
    <div aria-hidden className={`flex items-center justify-center bg-gradient-to-br ${TINT[category ?? ""] ?? "from-[#1b2b52] to-ink"} ${className ?? ""}`}>
      <span className="text-3xl font-black text-card/80">{name.slice(0, 1)}</span>
    </div>
  );
}
