"use client";

import { useState, useTransition } from "react";
import { PageTitle } from "@/components/staff/PageTitle";
import { useToast } from "@/components/staff/Toast";
import { saveRecipe } from "./actions";

type Drink = { id: string; name: string; active: boolean; sizes: { id: string; name: string }[] };

/** What each cup uses, per size: a grid of sizes × supplies. Stock is deducted from this when an order is confirmed. */
export function RecipesClient({ drinks, supplies, amounts }: { drinks: Drink[]; supplies: { id: string; name: string; unit: string }[]; amounts: Record<string, number> }) {
  const [drinkId, setDrinkId] = useState(drinks[0]?.id ?? "");
  const [draft, setDraft] = useState<Record<string, string>>({});
  const [onlyUsed, setOnlyUsed] = useState(true);
  const [pending, start] = useTransition();
  const toast = useToast();
  const drink = drinks.find((d) => d.id === drinkId);
  const val = (k: string) => draft[k] ?? (amounts[k] ? String(amounts[k]) : "");
  const changed = Object.entries(draft).filter(([k, v]) => (Number(v) || 0) !== (amounts[k] ?? 0));
  const used = (sid: string) => drink?.sizes.some((s) => val(`${s.id}:${sid}`) !== "");
  const rows = onlyUsed ? supplies.filter((s) => used(s.id)) : supplies;

  const pick = (id: string) => {
    if (changed.length && !confirm("Leave without saving the changes to this recipe?")) return;
    setDraft({}); setDrinkId(id);
  };

  return (
    <div className="section-in">
      <PageTitle title="Recipes" sub="How much of each supply one cup uses. Leave a cell empty (or 0) if the size doesn't use it." />
      <div className="-mx-4 mb-4 flex gap-2 overflow-x-auto px-4 [scrollbar-width:none]">
        {drinks.map((d) => (
          <button key={d.id} onClick={() => pick(d.id)} aria-pressed={drinkId === d.id}
            className={`chip press whitespace-nowrap rounded-full px-4 py-2.5 text-sm font-semibold ${drinkId === d.id ? "bg-ink text-mist" : "bg-card"} ${d.active ? "" : "opacity-60"}`}>{d.name}</button>
        ))}
      </div>
      {drink && (
        <section key={drink.id} className="swap-in overflow-x-auto rounded-[28px] bg-card p-4">
          <table className="w-full min-w-[480px] border-separate border-spacing-y-1.5">
            <thead>
              <tr className="text-left text-sm text-muted">
                <th className="px-2 font-medium">Supply</th>
                {drink.sizes.map((s) => <th key={s.id} className="w-32 px-2 font-semibold text-ink">{s.name}</th>)}
              </tr>
            </thead>
            <tbody>
              {rows.map((sup) => (
                <tr key={sup.id} className="line-in">
                  <td className="px-2 py-1 text-sm"><b>{sup.name}</b> <span className="text-muted">({sup.unit})</span></td>
                  {drink.sizes.map((s) => {
                    const k = `${s.id}:${sup.id}`;
                    const dirty = k in draft && (Number(draft[k]) || 0) !== (amounts[k] ?? 0);
                    return (
                      <td key={s.id} className="px-1">
                        <input inputMode="decimal" value={val(k)} onChange={(e) => setDraft({ ...draft, [k]: e.target.value.replace(/[^\d.]/g, "") })}
                          aria-label={`${sup.name} for ${drink.name} ${s.name}`}
                          className={`h-11 w-full rounded-xl px-3 text-right tabular-nums outline-none transition-colors duration-200 focus:ring-4 focus:ring-brand/20 ${dirty ? "bg-olive" : "bg-mist"}`} />
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
          <button type="button" className="mt-2 px-2 text-sm font-semibold" onClick={() => setOnlyUsed((v) => !v)}>
            {onlyUsed ? `+ Show all ${supplies.length} supplies` : "Show only what this drink uses"}
          </button>
        </section>
      )}
      {changed.length > 0 && (
        <div className="basket-bar sticky bottom-4 mt-5 flex justify-end gap-2">
          <button className="btn-ghost shadow-lg" onClick={() => setDraft({})}>Undo</button>
          <button className="btn-primary min-w-48 shadow-xl" disabled={pending} onClick={() => start(async () => {
            const err = await saveRecipe(changed.map(([k, v]) => { const [sizeId, supplyId] = k.split(":"); return { sizeId, supplyId, amount: Number(v) || 0 }; }));
            if (err) { toast(err, "error"); return; }
            setDraft({}); toast(`${drink?.name} recipe saved`);
          })}>{pending ? "Saving…" : `Save ${changed.length} ${changed.length === 1 ? "change" : "changes"}`}</button>
        </div>
      )}
    </div>
  );
}
