import { requireStaff } from "@/lib/auth";
import { getMenu } from "@/lib/menu";
import { CounterClient } from "./CounterClient";

export const metadata = { title: "Counter · Seven Coffee & Tea" };

export default async function CounterPage() {
  await requireStaff(["cashier"]);
  const menu = await getMenu();
  return <CounterClient menu={menu} />;
}
