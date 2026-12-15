import { connection } from "next/server";
import { getCustomer } from "@/lib/customer";
import { getMenu } from "@/lib/menu";
import { isWithinShopHours } from "@/lib/rules";
import { MenuClient } from "./MenuClient";

export const metadata = { title: "Menu · Seven Coffee & Tea" };

function greeting(now: Date): string {
  const h = Number(new Intl.DateTimeFormat("en-PH", { timeZone: "Asia/Manila", hour: "numeric", hourCycle: "h23" }).format(now));
  return h < 12 ? "Good morning" : h < 18 ? "Good afternoon" : "Good evening";
}

export default async function MenuPage() {
  await connection(); // menu, prices and open/closed state are per request
  const now = new Date();
  const [menu, me] = await Promise.all([getMenu(), getCustomer()]);
  const first = me?.fullName.split(" ")[0] || null;
  return <MenuClient menu={menu} open={isWithinShopHours(now)} greeting={greeting(now)} name={first} initial={(first ?? "S")[0].toUpperCase()} />;
}
