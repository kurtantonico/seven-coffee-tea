import Link from "next/link";
import { CartButton } from "@/components/CartButton";

export default function CustomerLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex min-h-full flex-1 flex-col">
      <header className="sticky top-0 z-30 border-b border-ink/5 bg-mist/80 text-ink backdrop-blur-md">
        <div className="mx-auto flex max-w-3xl items-center justify-between gap-3 px-4 py-3">
          <Link href="/" className="leading-tight">
            <span className="display block text-xl uppercase">Seven Coffee &amp; Tea</span>
            <span className="block text-xs text-lime">Tue–Sat · 6:30 AM–7:00 PM</span>
          </Link>
          <CartButton />
        </div>
      </header>
      <main className="mx-auto w-full max-w-3xl flex-1 p-4 pb-28">{children}</main>
      <footer className="pb-6 text-center text-xs text-muted/70">
        <Link href="/staff/login" className="underline">Staff</Link>
      </footer>
    </div>
  );
}
