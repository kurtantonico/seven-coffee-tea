import type { AddonKind } from "@/lib/drink-stage";

/** Small drawn icons for add-ons, in the app's ink colour, for the sheet's cup stack. */
export function AddonIcon({ kind, className = "h-5 w-5" }: { kind: AddonKind; className?: string }) {
  const common = { viewBox: "0 0 24 24", className, "aria-hidden": true } as const;
  switch (kind) {
    case "shot": // espresso cup with steam
      return (
        <svg {...common} fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
          <path d="M5 11h11v3a5 5 0 0 1-5 5h-1a5 5 0 0 1-5-5v-3Z" fill="currentColor" fillOpacity="0.15" />
          <path d="M16 12h1.5a2 2 0 0 1 0 4H16" /><path d="M4 21h14" />
          <path d="M9 4c-.8 1 .8 2 0 3M12.5 4c-.8 1 .8 2 0 3" />
        </svg>
      );
    case "pearls": // tapioca pearls with a shine
      return (
        <svg {...common} fill="currentColor">
          <circle cx="8" cy="15" r="3.6" /><circle cx="15.5" cy="15.5" r="3.6" /><circle cx="11.8" cy="8.6" r="3.6" />
          <circle cx="7" cy="14" r="0.9" fill="#fff" fillOpacity="0.7" /><circle cx="14.5" cy="14.5" r="0.9" fill="#fff" fillOpacity="0.7" />
          <circle cx="10.8" cy="7.6" r="0.9" fill="#fff" fillOpacity="0.7" />
        </svg>
      );
    case "cream": // whipped dollop
      return (
        <svg {...common} fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round">
          <path d="M4 18h16c0-2.4-1.8-3.6-3.6-3.6.6-2.6-1.4-4.4-3.6-3.9C12.4 8.3 11 7 9.2 7.5c.4 1.4-.6 2.6-2 2.8C5.4 10.6 4.6 12.6 6 14.4 4.8 14.8 4 16.2 4 18Z" fill="currentColor" fillOpacity="0.15" />
          <path d="M3 21h18" strokeLinecap="round" />
        </svg>
      );
    case "milk": // a drop of milk
      return (
        <svg {...common} fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round">
          <path d="M12 3.5c3.2 4 5.5 7.2 5.5 10a5.5 5.5 0 0 1-11 0c0-2.8 2.3-6 5.5-10Z" fill="currentColor" fillOpacity="0.15" />
          <path d="M9.4 14.2a2.7 2.7 0 0 0 2.4 2.6" strokeLinecap="round" />
        </svg>
      );
    case "drizzle": // syrup running down
      return (
        <svg {...common} fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
          <path d="M4 6c2.5 0 2.5 2 5 2s2.5-2 5-2 2.5 2 6 2" />
          <path d="M7 8v5.5a1.5 1.5 0 0 0 3 0V9M15 8v8a1.5 1.5 0 0 0 3 0V9" />
        </svg>
      );
    default: // a sparkle for anything else
      return (
        <svg {...common} fill="currentColor">
          <path d="M12 3l1.9 5.6L19.5 10l-5.6 1.9L12 17.5l-1.9-5.6L4.5 10l5.6-1.4L12 3Z" />
          <circle cx="18.5" cy="18" r="1.6" />
        </svg>
      );
  }
}
