import Link from "next/link";
import { BottomNav } from "@/components/BottomNav";
import { ArrowLeftIcon } from "@/components/icons";
import { SocialButtons } from "@/components/SocialButtons";
import { safeNext } from "@/lib/staff";
import { SignUpForm } from "./SignUpForm";

export const metadata = { title: "Create an account · Seven Coffee & Tea" };

export default async function SignUpPage({ searchParams }: { searchParams: Promise<{ next?: string }> }) {
  const next = safeNext((await searchParams).next);
  return (
    <>
      <main className="mx-auto flex w-full max-w-md flex-1 flex-col gap-5 px-4 pb-32 pt-5">
        <div className="flex items-center gap-3">
          <Link href={`/login?next=${encodeURIComponent(next)}`} aria-label="Back to sign in" className="press flex h-11 w-11 items-center justify-center rounded-full bg-card"><ArrowLeftIcon /></Link>
          <h1 className="text-3xl">Create an account</h1>
        </div>
        <p className="text-sm text-muted">We only keep your name, mobile and delivery address.</p>
        <SocialButtons next={next} divider="or with email" />
        <SignUpForm />
        <p className="text-center text-sm text-muted">Have an account? <Link href={`/login?next=${encodeURIComponent(next)}`} className="font-semibold text-ink">Sign in</Link></p>
      </main>
      <BottomNav />
    </>
  );
}
