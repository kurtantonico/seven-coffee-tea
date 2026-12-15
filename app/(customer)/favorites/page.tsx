import { connection } from "next/server";
import { getMenu } from "@/lib/menu";
import { FavoritesClient } from "./FavoritesClient";

export const metadata = { title: "Favorites · Seven Coffee & Tea" };

export default async function FavoritesPage() {
  await connection();
  return <FavoritesClient menu={await getMenu()} />;
}
