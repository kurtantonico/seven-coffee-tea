/** Line icons in the reference style: 1.8px stroke, round caps, currentColor. */
type P = { className?: string };
const base = {
  fill: "none", stroke: "currentColor", strokeWidth: 1.8, strokeLinecap: "round" as const,
  strokeLinejoin: "round" as const, viewBox: "0 0 24 24", "aria-hidden": true,
};

export const SearchIcon = ({ className = "h-5 w-5" }: P) => (
  <svg {...base} className={className}><circle cx="11" cy="11" r="7" /><path d="m20 20-3.5-3.5" /></svg>
);
export const BellIcon = ({ className = "h-5 w-5" }: P) => (
  <svg {...base} className={className}><path d="M6 8a6 6 0 1 1 12 0c0 7 3 8 3 8H3s3-1 3-8" /><path d="M10.3 20a2 2 0 0 0 3.4 0" /></svg>
);
export const HomeIcon = ({ className = "h-5 w-5" }: P) => (
  <svg {...base} className={className}><path d="M3 10.5 12 3l9 7.5" /><path d="M5 9.5V20h14V9.5" /><path d="M10 20v-5h4v5" /></svg>
);
export const BagIcon = ({ className = "h-5 w-5" }: P) => (
  <svg {...base} className={className}><path d="M5 8h14l-1 12H6L5 8Z" /><path d="M9 8V6a3 3 0 0 1 6 0v2" /></svg>
);
export const UserIcon = ({ className = "h-5 w-5" }: P) => (
  <svg {...base} className={className}><circle cx="12" cy="8" r="4" /><path d="M4 21a8 8 0 0 1 16 0" /></svg>
);
export const ReceiptIcon = ({ className = "h-5 w-5" }: P) => (
  <svg {...base} className={className}><path d="M6 3h12v18l-3-2-3 2-3-2-3 2V3Z" /><path d="M9 8h6M9 12h6" /></svg>
);
export const ArrowLeftIcon = ({ className = "h-5 w-5" }: P) => (
  <svg {...base} className={className}><path d="M19 12H5" /><path d="m11 6-6 6 6 6" /></svg>
);
export const PlusIcon = ({ className = "h-5 w-5" }: P) => (
  <svg {...base} className={className}><path d="M12 5v14M5 12h14" /></svg>
);
export const MinusIcon = ({ className = "h-5 w-5" }: P) => (
  <svg {...base} className={className}><path d="M5 12h14" /></svg>
);
export const HotCupIcon = ({ className = "h-5 w-5" }: P) => (
  <svg {...base} className={className}><path d="M4 10h13v4a6 6 0 0 1-6 6h-1a6 6 0 0 1-6-6v-4Z" /><path d="M17 11h1.5a2.5 2.5 0 0 1 0 5H16" /><path d="M8 3c0 1.5 1 1.5 1 3M12 3c0 1.5 1 1.5 1 3" /></svg>
);
export const IcedCupIcon = ({ className = "h-5 w-5" }: P) => (
  <svg {...base} className={className}><path d="M6 7h12l-1.5 14h-9L6 7Z" /><path d="M5 7h14" /><path d="M13 7l2-4" /><rect x="9" y="11" width="3" height="3" rx="0.6" /><rect x="12.5" y="14" width="2.5" height="2.5" rx="0.6" /></svg>
);
export const FrappeIcon = ({ className = "h-5 w-5" }: P) => (
  <svg {...base} className={className}><path d="M6 10h12l-1.5 11h-9L6 10Z" /><path d="M5 10a7 4 0 0 1 14 0" /><path d="M12 6V2" /></svg>
);
export const SparkleIcon = ({ className = "h-4 w-4" }: P) => (
  <svg {...base} className={className}><path d="M12 3l1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8L12 3Z" /><path d="M19 16v4M17 18h4" /></svg>
);
export const ClockIcon = ({ className = "h-5 w-5" }: P) => (
  <svg {...base} className={className}><circle cx="12" cy="12" r="9" /><path d="M12 7v5l3 2" /></svg>
);
