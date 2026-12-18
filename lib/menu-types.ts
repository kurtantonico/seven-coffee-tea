export type MenuSize = { id: string; name: string; price: number; isDefault: boolean };
export type MenuProduct = {
  id: string; name: string; description: string; imageUrl: string | null; categoryId: string; sizes: MenuSize[];
  /** The add-ons this drink offers (chosen by the admin). */
  addonIds: string[];
};
export type MenuAddon = { id: string; name: string; price: number };
export type MenuCategory = { id: string; name: string; products: MenuProduct[] };
export type Menu = { categories: MenuCategory[]; addons: MenuAddon[] };
