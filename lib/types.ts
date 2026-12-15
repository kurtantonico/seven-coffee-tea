export type OrderStatus =
  | "awaiting_payment"
  | "awaiting_verification"
  | "received"
  | "preparing"
  | "ready"
  | "picked_up"
  | "out_for_delivery"
  | "delivered"
  | "cancelled";

export type Role = "admin" | "cashier" | "barista";
export type Fulfilment = "pickup" | "delivery";
export type PayMethod = "cash" | "gcash" | "card";
export type PayPath = "counter" | "qr" | "gateway";

export type CartLine = { productId: string; sizeId: string; addonIds: string[]; qty: number };
