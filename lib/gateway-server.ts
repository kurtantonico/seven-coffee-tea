import "server-only";

/** Replaced in Task 8 with the PayMongo checkout. */
export async function startGatewayCheckout(orderId: string, trackingToken: string, amount: number) {
  void orderId; void amount;
  return { trackingToken, error: "Online GCash payment is not available right now. Please use GCash QR." };
}
