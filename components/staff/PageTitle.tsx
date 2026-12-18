/** Screen title in the app's style: big bold heading, one muted line, actions on the right. */
export function PageTitle({ title, sub, children }: { title: string; sub?: React.ReactNode; children?: React.ReactNode }) {
  return (
    <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
      <div className="min-w-0">
        <h1 className="text-3xl sm:text-4xl">{title}</h1>
        {sub && <p className="mt-1 text-sm text-muted">{sub}</p>}
      </div>
      {children && <div className="flex flex-wrap items-center gap-2">{children}</div>}
    </div>
  );
}

/** Empty list state: a pastel circle, a title and one line. */
export function Empty({ icon, title, text, tone = "bg-mint" }: { icon: React.ReactNode; title: string; text?: string; tone?: string }) {
  return (
    <div className="section-in flex min-h-[40vh] flex-col items-center justify-center gap-3 text-center">
      <span className={`flex h-20 w-20 items-center justify-center rounded-full ${tone} text-ink`}>{icon}</span>
      <h2 className="text-2xl">{title}</h2>
      {text && <p className="max-w-xs text-sm text-muted">{text}</p>}
    </div>
  );
}
