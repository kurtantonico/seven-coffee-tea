/* eslint-disable @next/next/no-img-element */

/**
 * The drink's photo when the admin has uploaded one; otherwise a black takeaway cup
 * with a cream "7" badge, after the reference mockup. Iced drinks get a clear cup.
 */
export function DrinkImage({ src, name, category, className }: { src: string | null; name: string; category?: string; className?: string }) {
  if (src) return <img src={src} alt={name} className={`object-contain drop-shadow-xl ${className ?? ""}`} />;
  const iced = category === "Milk tea" || category === "Frappe";
  return (
    <svg viewBox="0 0 120 140" aria-hidden className={`drop-shadow-[0_12px_14px_rgba(0,0,0,0.35)] ${className ?? ""}`}>
      {iced ? (
        <>
          <path d="M28 34h64l-8 96H36L28 34Z" fill="#ffffff" fillOpacity="0.55" stroke="#ffffff" strokeOpacity="0.8" strokeWidth="2" />
          <path d="M32 70h56l-5.3 60H37.3L32 70Z" fill={category === "Frappe" ? "#c08a5a" : "#d9b48a"} />
          <path d="M24 26c0-8 16-14 36-14s36 6 36 14v8H24v-8Z" fill="#ffffff" fillOpacity="0.85" />
          <rect x="64" y="0" width="6" height="40" rx="3" fill="#18221c" transform="rotate(14 67 20)" />
          <circle cx="60" cy="96" r="17" fill="#f7efdd" />
          <text x="60" y="104" textAnchor="middle" fontFamily="var(--font-anton), sans-serif" fontSize="22" fill="#18221c">7</text>
        </>
      ) : (
        <>
          <path d="M26 38h68l-9 96H35L26 38Z" fill="#141a16" />
          <path d="M20 28h80l-2 12H22l-2-12Z" fill="#232b25" />
          <path d="M28 18h64l4 10H24l4-10Z" fill="#2b342e" />
          <circle cx="60" cy="84" r="21" fill="#f7efdd" />
          <circle cx="60" cy="84" r="17" fill="none" stroke="#8a5a3b" strokeWidth="1.5" />
          <text x="60" y="94" textAnchor="middle" fontFamily="var(--font-anton), sans-serif" fontSize="26" fill="#5a3826">7</text>
        </>
      )}
    </svg>
  );
}
