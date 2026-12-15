type Supply = { id: string; name: string; unit: string; qty: number; target: number };

/** Supplies below their target level, with how much to buy to reach it. */
export function restockList(supplies: Supply[]) {
  return supplies
    .filter((s) => s.qty < s.target)
    .map(({ id, name, unit, qty, target }) => ({ id, name, unit, qty, suggested: target - qty }));
}
