import { requireStaff } from "@/lib/auth";

export default async function CounterPage() {
  await requireStaff(["cashier"]);
  return <h1 className="text-2xl font-bold">Counter</h1>;
}
