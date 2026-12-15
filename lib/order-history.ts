/** Tracking tokens of orders placed on this phone, newest first (guests have no account). */
export const ORDERS_KEY = "s7-orders";
export const LAST_ORDER_KEY = "s7-last-order";

export function readOrderTokens(): string[] {
  try {
    const list = JSON.parse(localStorage.getItem(ORDERS_KEY) ?? "[]");
    const last = localStorage.getItem(LAST_ORDER_KEY);
    const all = Array.isArray(list) ? list.filter((t): t is string => typeof t === "string") : [];
    return last && !all.includes(last) ? [last, ...all] : all;
  } catch { return []; }
}

export function rememberOrder(token: string) {
  try {
    const all = [token, ...readOrderTokens().filter((t) => t !== token)].slice(0, 50);
    localStorage.setItem(ORDERS_KEY, JSON.stringify(all));
    localStorage.setItem(LAST_ORDER_KEY, token);
  } catch { /* storage blocked: history just stays empty */ }
}
