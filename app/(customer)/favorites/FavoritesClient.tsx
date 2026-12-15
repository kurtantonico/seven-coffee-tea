"use client";

import Link from "next/link";
import { HeartIcon } from "@/components/icons";
import { useFavorites } from "@/lib/favorites";
import type { Menu } from "@/lib/menu-types";
import { ExploreClient } from "../explore/ExploreClient";

/** Hearted drinks (kept on this phone), in the same grid as Explore. */
export function FavoritesClient({ menu }: { menu: Menu }) {
  const { ids } = useFavorites();
  return (
    <ExploreClient menu={menu} only={ids} title="Favorites" empty={
      <div className="flex min-h-[55vh] flex-col items-center justify-center gap-4 text-center">
        <span className="flex h-20 w-20 items-center justify-center rounded-full bg-blush text-lime"><HeartIcon className="h-9 w-9" /></span>
        <h2 className="text-2xl">No favorites yet</h2>
        <p className="max-w-xs text-sm text-muted">Tap the heart on any drink to keep it here.</p>
        <Link href="/explore" className="btn-primary w-full max-w-xs">Explore the menu</Link>
      </div>
    } />
  );
}
