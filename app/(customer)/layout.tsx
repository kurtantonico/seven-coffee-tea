import { BottomNav } from "@/components/BottomNav";

export default function CustomerLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex min-h-full flex-1 flex-col">
      <main className="mx-auto w-full max-w-md flex-1 px-4 pb-32 pt-5">{children}</main>
      <BottomNav />
    </div>
  );
}
