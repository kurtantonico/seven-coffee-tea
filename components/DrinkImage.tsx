/* eslint-disable @next/next/no-img-element */
const TINT: Record<string, string> = { Coffee: "from-roast to-espresso", "Milk tea": "from-caramel to-roast", Frappe: "from-amber-200 to-caramel" };

export function DrinkImage({ src, name, category, className }: { src: string | null; name: string; category?: string; className?: string }) {
  if (src) return <img src={src} alt={name} className={`object-cover ${className ?? ""}`} />;
  return (
    <div aria-hidden className={`flex items-center justify-center bg-gradient-to-br ${TINT[category ?? ""] ?? "from-roast to-espresso"} ${className ?? ""}`}>
      <span className="text-3xl font-black text-foam/80">{name.slice(0, 1)}</span>
    </div>
  );
}
