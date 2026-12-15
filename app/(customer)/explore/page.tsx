import { connection } from "next/server";
import { getMenu } from "@/lib/menu";
import { ExploreClient } from "./ExploreClient";

export const metadata = { title: "Explore · Seven Coffee & Tea" };

export default async function ExplorePage() {
  await connection();
  return <ExploreClient menu={await getMenu()} />;
}
