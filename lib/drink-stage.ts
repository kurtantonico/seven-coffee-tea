/** How the drink photo in the options sheet reacts to the size and add-ons picked. */

/** Cup scale for the size at `index` of `count` sizes: smaller sizes shrink, larger grow (88%–110%). */
export function sizeScale(index: number, count: number): number {
  if (count <= 1) return 1;
  const lo = Math.max(0.88, 1 - 0.04 * count);
  const hi = Math.min(1.1, 1 + 0.04 * count);
  return lo + ((hi - lo) * index) / (count - 1);
}

export type AddonKind = "shot" | "pearls" | "milk" | "cream" | "drizzle" | "other";

/** Which little icon an add-on gets, from its name (the admin can add any add-on). */
export function addonKind(name: string): AddonKind {
  const n = name.toLowerCase();
  if (/shot|espresso/.test(n)) return "shot";
  if (/pearl|boba|tapioca/.test(n)) return "pearls";
  if (/cream|whip|foam/.test(n)) return "cream";
  if (/milk|oat|soy|almond/.test(n)) return "milk";
  if (/drizzle|syrup|caramel|sauce|chocolate/.test(n)) return "drizzle";
  return "other";
}

export type Particle = { x: number; endX: number; delay: number; duration: number; spin: number; size: number };

/**
 * A shower of add-on pieces: they start spread across the top of the photo (x in % of its
 * width) and fall into the cup's mouth near the middle, a few ms apart. All done within ~1 s.
 */
export function showerParticles(rand: () => number, count = 16): Particle[] {
  return Array.from({ length: count }, (_, i) => {
    const spread = rand();
    return {
      x: 30 + spread * 40,
      endX: 40 + (0.25 + spread * 0.5) * 20 + (rand() - 0.5) * 4,
      delay: Math.round((i / Math.max(1, count - 1)) * 200 + rand() * 60),
      duration: Math.round(520 + rand() * 240),
      spin: Math.round((rand() - 0.5) * 240),
      size: 0.75 + rand() * 0.5,
    };
  }).map((p) => ({ ...p, endX: Math.min(60, Math.max(40, p.endX)) }));
}
