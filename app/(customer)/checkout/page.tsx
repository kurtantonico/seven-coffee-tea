import { getMenu } from "@/lib/menu";
import { isWithinShopHours } from "@/lib/rules";
import { getPublicSettings } from "@/lib/shop";
import { openDays, timeSlots } from "@/lib/slots";
import { CheckoutForm } from "./CheckoutForm";

export const metadata = { title: "Checkout · Seven Coffee & Tea" };

export default async function CheckoutPage() {
  const [menu, settings] = await Promise.all([getMenu(), getPublicSettings()]);
  const now = new Date();
  return (
    <CheckoutForm menu={menu} settings={settings} open={isWithinShopHours(now)}
      days={openDays(now)} times={timeSlots()} gatewayEnabled={(process.env.PAYMONGO_SECRET_KEY ?? "").startsWith("sk_test_")} />
  );
}
