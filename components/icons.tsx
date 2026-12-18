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
export const ChevronRightIcon = ({ className = "h-5 w-5" }: P) => (
  <svg {...base} className={className}><path d="m9 6 6 6-6 6" /></svg>
);
export const PinIcon = ({ className = "h-5 w-5" }: P) => (
  <svg {...base} className={className}><path d="M12 21s-7-6.2-7-12a7 7 0 0 1 14 0c0 5.8-7 12-7 12Z" /><circle cx="12" cy="9" r="2.5" /></svg>
);
export const StoreIcon = ({ className = "h-5 w-5" }: P) => (
  <svg {...base} className={className}><path d="M4 9.5 5.5 4h13L20 9.5" /><path d="M4 9.5a2.7 2.7 0 0 0 5.3 0 2.7 2.7 0 0 0 5.4 0 2.7 2.7 0 0 0 5.3 0" /><path d="M5 11v9h14v-9" /><path d="M10 20v-5h4v5" /></svg>
);
export const WalletIcon = ({ className = "h-5 w-5" }: P) => (
  <svg {...base} className={className}><rect x="3" y="6" width="18" height="14" rx="3" /><path d="M3 10h18" /><circle cx="16.5" cy="14.5" r="1" /></svg>
);
export const QrIcon = ({ className = "h-5 w-5" }: P) => (
  <svg {...base} className={className}><rect x="4" y="4" width="6" height="6" rx="1" /><rect x="14" y="4" width="6" height="6" rx="1" /><rect x="4" y="14" width="6" height="6" rx="1" /><path d="M14 14h2v2h-2zM18 18h2v2h-2zM18 14h2M14 18v2" /></svg>
);
export const CardIcon = ({ className = "h-5 w-5" }: P) => (
  <svg {...base} className={className}><rect x="3" y="5" width="18" height="14" rx="3" /><path d="M3 10h18M7 15h4" /></svg>
);
export const CheckIcon = ({ className = "h-4 w-4" }: P) => (
  <svg {...base} className={className}><path d="m5 12.5 4.5 4.5L19 7.5" /></svg>
);
export const CloseIcon = ({ className = "h-5 w-5" }: P) => (
  <svg {...base} className={className}><path d="M6 6l12 12M18 6 6 18" /></svg>
);
export const ClipIcon = ({ className = "h-5 w-5" }: P) => (
  <svg {...base} className={className}><path d="M20 11.5 12 19.5a5 5 0 0 1-7-7l8.5-8.5a3.3 3.3 0 0 1 4.7 4.7L9.7 17.2a1.7 1.7 0 0 1-2.4-2.4L15 7" /></svg>
);
export const HeartIcon = ({ className = "h-5 w-5", filled = false }: P & { filled?: boolean }) => (
  <svg {...base} className={className} fill={filled ? "currentColor" : "none"}><path d="M12 20s-7.5-4.6-9.2-9.4C1.6 7.2 3.8 4 7.2 4c2 0 3.6 1.1 4.8 2.8C13.2 5.1 14.8 4 16.8 4c3.4 0 5.6 3.2 4.4 6.6C19.5 15.4 12 20 12 20Z" /></svg>
);
export const BasketIcon = ({ className = "h-5 w-5" }: P) => (
  <svg {...base} className={className}><path d="M4 10h16l-1.6 9a2 2 0 0 1-2 1.6H7.6a2 2 0 0 1-2-1.6L4 10Z" /><path d="M8.5 10 11 4M15.5 10 13 4M3 10h18M9 14v3M15 14v3" /></svg>
);
export const FilterIcon = ({ className = "h-5 w-5" }: P) => (
  <svg {...base} className={className}><path d="M4 7h10M18 7h2M4 17h4M12 17h8" /><circle cx="16" cy="7" r="2" /><circle cx="10" cy="17" r="2" /></svg>
);
export const EyeIcon = ({ className = "h-5 w-5" }: P) => (
  <svg {...base} className={className}><path d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12Z" /><circle cx="12" cy="12" r="3" /></svg>
);
export const EyeOffIcon = ({ className = "h-5 w-5" }: P) => (
  <svg {...base} className={className}><path d="M10.6 5.6A9.8 9.8 0 0 1 12 5.5c6 0 9.5 6.5 9.5 6.5a17 17 0 0 1-2.6 3.4M6.6 6.6C3.9 8.3 2.5 12 2.5 12S6 18.5 12 18.5a9.6 9.6 0 0 0 5.4-1.6" /><path d="M9.9 9.9a3 3 0 0 0 4.2 4.2" /><path d="m3 3 18 18" /></svg>
);
