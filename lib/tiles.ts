/** Drink pastels from the brand palette (peach, rose, sage, taro first), cycled through the menu. */
export const TILES = ["bg-peach", "bg-blush", "bg-mint", "bg-lavender", "bg-sky", "bg-olive"] as const;
export const tileFor = (i: number) => TILES[i % TILES.length];
