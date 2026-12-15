import { signInWithProvider } from "@/app/login/actions";

const G = () => (
  <svg viewBox="0 0 24 24" className="h-5 w-5" aria-hidden><path fill="#4285F4" d="M22.6 12.2c0-.7-.1-1.4-.2-2H12v3.9h6a5.1 5.1 0 0 1-2.2 3.4v2.8h3.6c2.1-1.9 3.2-4.8 3.2-8.1Z"/><path fill="#34A853" d="M12 23c3 0 5.5-1 7.4-2.7l-3.6-2.8c-1 .7-2.3 1.1-3.8 1.1-2.9 0-5.4-2-6.3-4.6H2v2.9A11 11 0 0 0 12 23Z"/><path fill="#FBBC05" d="M5.7 14a6.6 6.6 0 0 1 0-4.2V7H2a11 11 0 0 0 0 10l3.7-3Z"/><path fill="#EA4335" d="M12 5.4c1.6 0 3.1.6 4.2 1.7l3.2-3.2A11 11 0 0 0 2 7l3.7 2.9C6.6 7.3 9.1 5.4 12 5.4Z"/></svg>
);
const F = () => (
  <svg viewBox="0 0 24 24" className="h-5 w-5" aria-hidden><circle cx="12" cy="12" r="11" fill="#1877F2"/><path fill="#fff" d="M13.4 21.9v-7.1h2.4l.4-2.8h-2.8v-1.8c0-.8.2-1.4 1.4-1.4h1.5V6.3a19 19 0 0 0-2.2-.1c-2.2 0-3.7 1.3-3.7 3.8V12H8v2.8h2.4v7.1h3Z"/></svg>
);
const A = () => (
  <svg viewBox="0 0 24 24" className="h-5 w-5" aria-hidden fill="currentColor"><path d="M16.4 12.6c0-2.5 2-3.7 2.1-3.7a4.6 4.6 0 0 0-3.6-2c-1.5-.2-3 .9-3.7.9-.8 0-2-.9-3.2-.8a4.8 4.8 0 0 0-4 2.4c-1.7 3-.4 7.4 1.2 9.8.8 1.2 1.8 2.5 3 2.4 1.2 0 1.7-.8 3.1-.8 1.5 0 1.9.8 3.2.8 1.3 0 2.2-1.2 3-2.4a10 10 0 0 0 1.4-2.8 4.3 4.3 0 0 1-2.5-3.8ZM14 5.2a4.3 4.3 0 0 0 1-3.2 4.5 4.5 0 0 0-3 1.5 4.1 4.1 0 0 0-1 3.1 3.7 3.7 0 0 0 3-1.4Z"/></svg>
);

/** Which social providers are switched on in Supabase (public endpoint, rechecked every minute). */
async function enabledProviders(): Promise<Record<string, boolean>> {
  try {
    const r = await fetch(`${process.env.NEXT_PUBLIC_SUPABASE_URL}/auth/v1/settings`, {
      headers: { apikey: process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY! }, next: { revalidate: 60 },
    });
    return (await r.json()).external ?? {};
  } catch { return {}; }
}

/**
 * "Continue with …" buttons, shown only for providers enabled in the Supabase dashboard.
 * Only the person's name is kept from the provider.
 */
export async function SocialButtons({ next = "/", divider }: { next?: string; divider?: string }) {
  const on = await enabledProviders();
  const providers = [
    { id: "google", label: "Continue with Google", Icon: G },
    { id: "facebook", label: "Continue with Facebook", Icon: F },
    { id: "apple", label: "Continue with Apple", Icon: A },
  ].filter((p) => on[p.id]);
  if (providers.length === 0) return null;
  return (
    <>
    <div className="flex flex-col gap-2.5">
      {providers.map(({ id, label, Icon }) => (
        <form key={id} action={signInWithProvider}>
          <input type="hidden" name="provider" value={id} />
          <input type="hidden" name="next" value={next} />
          <button className="btn w-full gap-3 bg-ink text-mist"><Icon /> {label}</button>
        </form>
      ))}
    </div>
    {divider && <div className="flex items-center gap-3 text-xs text-muted"><span className="h-px flex-1 bg-ink/10" />{divider}<span className="h-px flex-1 bg-ink/10" /></div>}
    </>
  );
}
