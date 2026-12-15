/**
 * Short vibrations for the checkout moments. Uses the Vibration API, which works on Android
 * browsers; iPhone Safari does not support it, so there it is silently skipped.
 */
const PATTERNS = {
  tick: 8,              // knob crosses the confirm point
  tap: 14,              // a confirmed press
  success: [30, 60, 40, 60, 90], // order placed
  error: [20, 50, 20],  // checkout said no
} as const;

export function haptic(kind: keyof typeof PATTERNS) {
  try {
    if (typeof navigator !== "undefined" && "vibrate" in navigator) navigator.vibrate(PATTERNS[kind] as number | number[]);
  } catch { /* not allowed (e.g. no user gesture yet) */ }
}
