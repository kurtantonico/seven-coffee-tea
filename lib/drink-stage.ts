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
