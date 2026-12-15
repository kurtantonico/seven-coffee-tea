import { requireStaff } from "@/lib/auth";

export default async function ReportsPage() {
  await requireStaff(["admin"]);
  return <h1 className="text-2xl font-bold">Reports</h1>;
}
