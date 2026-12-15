/* eslint-disable @next/next/no-img-element */
const TINT: Record<string, string> = { Coffee: "from-blush to-[#e48f88]", "Milk tea": "from-olive to-[#b5c06b]", Frappe: "from-lime to-[#e3a923]" };

export function DrinkImage({ src, name, category, className }: { src: string | null; name: string; category?: string; className?: string }) {
  if (src) return <img src={src} alt={name} className={`object-cover ${className ?? ""}`} />;
  return (
    <div aria-hidden className={`flex items-center justify-center bg-gradient-to-br ${TINT[category ?? ""] ?? "from-blush to-[#e48f88]"} ${className ?? ""}`}>
      <span className="text-3xl font-black text-mist/70">{name.slice(0, 1)}</span>
    </div>
  );
}
