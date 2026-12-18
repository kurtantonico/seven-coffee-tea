"use client";

import { useRef, useState } from "react";
import { EyeIcon, EyeOffIcon } from "./icons";

/** Password field with a show/hide eye. Keeps focus and the cursor where they were. */
export function PasswordInput(props: Omit<React.InputHTMLAttributes<HTMLInputElement>, "type">) {
  const [shown, setShown] = useState(false);
  const input = useRef<HTMLInputElement>(null);
  const toggle = () => {
    const el = input.current;
    const pos = el ? [el.selectionStart, el.selectionEnd] : null;
    setShown((s) => !s);
    requestAnimationFrame(() => { if (el && pos && document.activeElement === el) el.setSelectionRange(pos[0], pos[1]); });
  };
  return (
    <div className="relative">
      <input {...props} ref={input} type={shown ? "text" : "password"} className={`${props.className ?? "field"} pr-14`} />
      <button type="button" onClick={toggle} onMouseDown={(e) => e.preventDefault()}
        aria-label={shown ? "Hide password" : "Show password"} aria-pressed={shown}
        className="press absolute inset-y-0 right-1 my-auto flex h-11 w-11 items-center justify-center rounded-full text-muted hover:text-ink">
        <span key={String(shown)} className="swap-in">{shown ? <EyeOffIcon /> : <EyeIcon />}</span>
      </button>
    </div>
  );
}
