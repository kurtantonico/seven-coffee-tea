/** Pastel tile colours from the reference, cycled through the menu. */
export const TILES = ["bg-peach", "bg-blush", "bg-sky", "bg-lavender", "bg-olive", "bg-mint"] as const;
export const tileFor = (i: number) => TILES[i % TILES.length];
