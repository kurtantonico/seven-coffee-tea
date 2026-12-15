import Link from "next/link";
import { ArrowLeftIcon } from "@/components/icons";
import { SocialButtons } from "@/components/SocialButtons";
import { safeNext } from "@/lib/staff";
import { SignUpForm } from "./SignUpForm";

export const metadata = { title: "Create an account · Seven Coffee & Tea" };

export default async function SignUpPage({ searchParams }: { searchParams: Promise<{ next?: string }> }) {
  const next = safeNext((await searchParams).next);
  return (
    <main className="mx-auto flex w-full max-w-md flex-1 flex-col px-4 pb-8 pt-5">
      <Link href={`/login?next=${encodeURIComponent(next)}`} aria-label="Back to sign in"
        className="press flex h-14 w-14 items-center justify-center rounded-full bg-card text-ink"><ArrowLeftIcon className="h-6 w-6" /></Link>
      <div className="flex flex-1 flex-col justify-center gap-5 py-6">
        <div>
          <h1 className="text-[44px]">Create an account</h1>
          <p className="mt-1 text-sm text-muted">We only keep your name, mobile and delivery address.</p>
        </div>
        <SocialButtons next={next} divider="or with email" />
        <SignUpForm />
        <p className="text-center text-sm text-muted">Have an account? <Link href={`/login?next=${encodeURIComponent(next)}`} className="font-semibold text-ink">Sign in</Link></p>
      </div>
    </main>
  );
}
