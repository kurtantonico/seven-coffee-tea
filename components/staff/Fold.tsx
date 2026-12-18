/** Wraps a list card so it can fold away (see `.fold` in globals.css). Spacing lives inside, so the gap closes too. */
export function Fold({ leaving, children, className = "", gap = "pb-3" }: {
  leaving?: boolean; children: React.ReactNode; className?: string; gap?: string;
}) {
  return (
    <div className="fold" data-leaving={leaving || undefined} aria-hidden={leaving || undefined}>
      <div><div className={`${gap} ${className}`}>{children}</div></div>
    </div>
  );
}
