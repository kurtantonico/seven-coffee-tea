import { connection } from "next/server";
import { getCustomer } from "@/lib/customer";
import { getEtaModel, queueCups } from "@/lib/eta-server";
import { getMenu } from "@/lib/menu";
import { gatewayEnabled } from "@/lib/paymongo";
import { isWithinShopHours } from "@/lib/rules";
import { getPublicSettings } from "@/lib/shop";
import { openDays, timeSlots } from "@/lib/slots";
import { CheckoutForm } from "./CheckoutForm";

export const metadata = { title: "Checkout · Seven Coffee & Tea" };

export default async function CheckoutPage() {
  await connection(); // menu, prices and open/closed state are per request
  const [menu, settings, me, etaModel, queue] = await Promise.all([
    getMenu(), getPublicSettings(), getCustomer(), getEtaModel().catch(() => null), queueCups().catch(() => 0),
  ]);
  const now = new Date();
  return (
    <CheckoutForm menu={menu} settings={settings} open={isWithinShopHours(now)}
      days={openDays(now)} times={timeSlots()} gatewayEnabled={gatewayEnabled()} etaModel={etaModel} queueCups={queue}
      profile={me ? { name: me.fullName, phone: me.phone, address: me.address } : null} />
  );
}
