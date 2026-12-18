"use client";

import { useSyncExternalStore } from "react";
import { createPortal } from "react-dom";

const noop = () => () => {};

/**
 * Draws full-screen layers (sheets, splash, toasts) straight into <body>, so an animated or
 * clipped parent can never shrink the backdrop to its own box or hide the panel.
 */
export function Portal({ children }: { children: React.ReactNode }) {
  const ready = useSyncExternalStore(noop, () => true, () => false);
  return ready ? createPortal(children, document.body) : null;
}
