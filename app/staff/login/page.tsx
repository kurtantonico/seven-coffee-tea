import { LoginForm } from "./LoginForm";

export const metadata = { title: "Staff login · Seven Coffee & Tea" };

export default async function StaffLoginPage({ searchParams }: { searchParams: Promise<{ error?: string }> }) {
  const { error } = await searchParams;
  const notice = error === "inactive" ? "This account is deactivated. Ask the admin."
    : error === "idle" ? "You were logged out because the screen was left idle." : undefined;
  return (
    <main className="mx-auto flex w-full max-w-sm flex-1 flex-col justify-center gap-6 p-6">
      <div className="text-center">
        <p className="text-sm font-semibold uppercase tracking-widest text-caramel">Staff only</p>
        <h1 className="text-3xl font-bold">Seven Coffee &amp; Tea</h1>
      </div>
      <LoginForm notice={notice} />
    </main>
  );
}
