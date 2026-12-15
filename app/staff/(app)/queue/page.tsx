import { requireStaff } from "@/lib/auth";

export default async function QueuePage() {
  await requireStaff(["barista", "cashier"]);
  return <h1 className="text-2xl font-bold">Order queue</h1>;
}
