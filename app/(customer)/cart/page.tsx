import { connection } from "next/server";
import { getMenu } from "@/lib/menu";
import { CartClient } from "./CartClient";

export const metadata = { title: "Cart · Seven Coffee & Tea" };

export default async function CartPage() {
  await connection();
  return <CartClient menu={await getMenu()} />;
}
