"use client";

export function PrintButton() {
  return <button className="btn-accent no-print min-h-11" onClick={() => window.print()}>Print list</button>;
}
