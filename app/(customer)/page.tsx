import { connection } from "next/server";
import { getMenu } from "@/lib/menu";
import { isWithinShopHours } from "@/lib/rules";
import { MenuClient } from "./MenuClient";

export const metadata = { title: "Menu · Seven Coffee & Tea" };

export default async function MenuPage() {
  await connection(); // menu, prices and open/closed state are per request
  const menu = await getMenu();
  const open = isWithinShopHours(new Date());
  return (
    <>
      {!open && (
        <p className="mb-4 rounded-xl bg-brand/25 p-3 text-sm font-medium">
          We&apos;re closed right now — you can schedule for our next opening.
        </p>
      )}
      <MenuClient menu={menu} />
    </>
  );
}
