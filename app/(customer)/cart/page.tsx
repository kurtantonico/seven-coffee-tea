import { redirect } from "next/navigation";

/** The basket lives on the checkout screen now (one step, food-delivery style). */
export default function CartPage() {
  redirect("/checkout");
}
