/**
 * Expands and collapses a section instead of letting it pop in and shove the page (row 4).
 * Content stays mounted so it can animate out; a disabled fieldset keeps hidden fields out
 * of the form submission and of required-field validation.
 */
export function Reveal({ open, children, className }: { open: boolean; children: React.ReactNode; className?: string }) {
  return (
    <div className="reveal" data-open={open || undefined} aria-hidden={!open}>
      <fieldset disabled={!open} inert={!open} className={`m-0 min-w-0 border-0 p-0 ${className ?? ""}`}>{children}</fieldset>
    </div>
  );
}
