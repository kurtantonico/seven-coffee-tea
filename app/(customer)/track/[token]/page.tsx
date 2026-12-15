import { notFound } from "next/navigation";
import { getTrackedOrder, publicView } from "@/lib/tracking";
import { TrackClient } from "./TrackClient";

export const metadata = { title: "Your order · Seven Coffee & Tea" };

export default async function TrackPage({ params, searchParams }: {
  params: Promise<{ token: string }>; searchParams: Promise<{ upload?: string }>;
}) {
  const [{ token }, { upload }] = await Promise.all([params, searchParams]);
  const order = await getTrackedOrder(token);
  if (!order) notFound();
  return <TrackClient token={token} initial={publicView(order)} uploadFailed={upload === "failed"} />;
}
