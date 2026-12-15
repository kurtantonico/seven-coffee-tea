/** All amounts are whole centavos. */
export function lineTotal(sizePrice: number, addonPrices: number[], qty: number): number {
  const unit = addonPrices.reduce((sum, p) => sum + p, sizePrice);
  return unit * qty;
}

export function orderTotal(lines: number[], deliveryFee: number): number {
  return lines.reduce((sum, l) => sum + l, deliveryFee);
}
