"use client";

/* eslint-disable @next/next/no-img-element */
import { useEffect, useMemo, useState, useTransition } from "react";
import { BottomSheet } from "@/components/BottomSheet";
import { DrinkImage } from "@/components/DrinkImage";
import { CheckIcon, CloseIcon, PlusIcon } from "@/components/icons";
import { PageTitle } from "@/components/staff/PageTitle";
import { useToast } from "@/components/staff/Toast";
import { formatPeso, pesosToCentavos } from "@/lib/money";
import { tileFor } from "@/lib/tiles";
import { saveAddon, saveProduct, type ProductInput } from "./actions";

export type AdminProduct = {
  id: string; categoryId: string; name: string; description: string; active: boolean; imageUrl: string | null; addonIds: string[];
  sizes: { id: string; name: string; price: number; isDefault: boolean }[];
};
type Addon = { id: string; name: string; price: number; active: boolean };

/** Menu editor: drinks by category (with sizes, prices, photo, on/off) and add-ons. */
export function MenuAdminClient({ categories, products, addons }: { categories: { id: string; name: string }[]; products: AdminProduct[]; addons: Addon[] }) {
  const [edit, setEdit] = useState<AdminProduct | "new" | null>(null);
  const [addon, setAddon] = useState<Addon | "new" | null>(null);
  let n = 0;
  return (
    <div className="section-in">
      <PageTitle title="Menu">
        <button className="btn-accent min-h-11" onClick={() => setEdit("new")}><PlusIcon className="mr-1 h-4 w-4" />Add a drink</button>
      </PageTitle>
      {categories.map((c) => {
        const list = products.filter((p) => p.categoryId === c.id);
        if (!list.length) return null;
        return (
          <section key={c.id} className="mb-6">
            <h2 className="mb-3 text-xl">{c.name}</h2>
            <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
              {list.map((p) => {
                const i = n++;
                return (
                  <li key={p.id} className="tile-in" style={{ "--d": `${Math.min(i, 12) * 30}ms` } as React.CSSProperties}>
                    <button onClick={() => setEdit(p)} className={`press relative flex min-h-48 w-full flex-col rounded-[24px] p-3 text-left transition-opacity duration-300 ${tileFor(i)} ${p.active ? "" : "opacity-50 grayscale"}`}>
                      <span className="pr-10 font-bold leading-tight">{p.name}</span>
                      {!p.active && <span className="absolute right-2 top-2 rounded-full bg-ink px-2 py-0.5 text-xs font-semibold text-mist">Off</span>}
                      <DrinkImage src={p.imageUrl} name={p.name} category={c.name} className="mx-auto my-1 h-24 w-auto flex-1" />
                      <span className="text-sm font-semibold">{p.sizes.map((s) => `${s.name} ${formatPeso(s.price)}`).join(" · ")}</span>
                    </button>
                  </li>
                );
              })}
            </ul>
          </section>
        );
      })}

      <section className="mt-8">
        <div className="mb-3 flex items-center justify-between">
          <h2 className="text-xl">Add-ons</h2>
          <button className="btn-ghost min-h-10 text-sm" onClick={() => setAddon("new")}><PlusIcon className="mr-1 h-4 w-4" />New add-on</button>
        </div>
        <ul className="flex flex-wrap gap-2">
          {addons.map((a) => (
            <li key={a.id}>
              <button onClick={() => setAddon(a)} className={`press rounded-full bg-card px-4 py-2.5 text-sm font-semibold ${a.active ? "" : "text-muted line-through"}`}>
                {a.name} · {formatPeso(a.price)}
              </button>
            </li>
          ))}
        </ul>
      </section>

      {edit && <ProductSheet p={edit === "new" ? null : edit} categories={categories} addons={addons} onClose={() => setEdit(null)} />}
      {addon && <AddonSheet a={addon === "new" ? null : addon} onClose={() => setAddon(null)} />}
    </div>
  );
}

type SizeDraft = { id?: string; name: string; price: string; isDefault: boolean; key: string };

function ProductSheet({ p, categories, addons, onClose }: { p: AdminProduct | null; categories: { id: string; name: string }[]; addons: Addon[]; onClose: () => void }) {
  const [addonIds, setAddonIds] = useState<string[]>(p?.addonIds ?? []);
  const [name, setName] = useState(p?.name ?? "");
  const [description, setDescription] = useState(p?.description ?? "");
  const [categoryId, setCategoryId] = useState(p?.categoryId ?? categories[0]?.id ?? "");
  const [active, setActive] = useState(p?.active ?? true);
  const [sizes, setSizes] = useState<SizeDraft[]>(p?.sizes.map((s) => ({ id: s.id, name: s.name, price: (s.price / 100).toString(), isDefault: s.isDefault, key: s.id }))
    ?? [{ name: "Regular", price: "", isDefault: true, key: "new-0" }]);
  const [photo, setPhoto] = useState<File | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();
  const toast = useToast();
  const blob = useMemo(() => (photo ? URL.createObjectURL(photo) : null), [photo]);
  useEffect(() => () => { if (blob) URL.revokeObjectURL(blob); }, [blob]);
  const preview = blob ?? p?.imageUrl ?? null;
  const setSize = (k: string, patch: Partial<SizeDraft>) =>
    setSizes((list) => list.map((s) => (s.key === k ? { ...s, ...patch } : patch.isDefault ? { ...s, isDefault: false } : s)));

  const submit = (close: () => void) => start(async () => {
    let parsed: ProductInput["sizes"];
    try { parsed = sizes.map((s) => ({ id: s.id, name: s.name.trim(), price: pesosToCentavos(s.price), is_default: s.isDefault })); }
    catch { setError("Enter every price, like 120 or 49.50."); return; }
    const form = new FormData();
    if (!name.trim()) { setError("Write the drink name."); return; }
    if (!categoryId) { setError("Choose a category."); return; }
    form.set("product", JSON.stringify({ id: p?.id, category_id: categoryId, name, description, active, sizes: parsed, addon_ids: addonIds }));
    if (photo) form.set("photo", photo);
    const err = await saveProduct(form);
    if (err) { setError(err); return; }
    toast(p ? `${name} saved` : `${name} added to the menu`); close();
  });

  return (
    <BottomSheet title={p ? `Edit ${p.name}` : "Add a drink"} onClose={onClose}
      footer={(close) => <button className="btn-primary w-full" disabled={pending} onClick={() => submit(close)}>{pending ? "Saving…" : "Save drink"}</button>}>
      <div className="flex flex-col gap-4 px-5 pb-4">
        <label className="press flex cursor-pointer items-center gap-4 rounded-2xl bg-card p-3">
          <span className="flex h-24 w-24 shrink-0 items-center justify-center overflow-hidden rounded-xl bg-mist">
            {preview ? <img key={preview} src={preview} alt="" className="swap-in h-full w-full object-contain" /> : <DrinkImage src={null} name={name} className="h-20 w-auto" />}
          </span>
          <span className="text-sm"><b>{preview ? "Change photo" : "Add photo"}</b><span className="block text-muted">A cut-out PNG or WEBP looks best.</span></span>
          <input type="file" accept="image/jpeg,image/png,image/webp" className="sr-only" onChange={(e) => setPhoto(e.target.files?.[0] ?? null)} />
        </label>
        <label><span className="label">Drink name</span><input value={name} onChange={(e) => setName(e.target.value)} className="field" placeholder="Spanish Latte" /></label>
        <label><span className="label">Description</span><textarea value={description} onChange={(e) => setDescription(e.target.value)} rows={2} className="field py-3" placeholder="Espresso, milk and sweet condensed cream" /></label>
        <div>
          <span className="label">Category</span>
          <div className="flex flex-wrap gap-2">
            {categories.map((c) => (
              <button key={c.id} type="button" aria-pressed={categoryId === c.id} onClick={() => setCategoryId(c.id)}
                className={`chip press rounded-full px-4 py-2 text-sm font-semibold ${categoryId === c.id ? "bg-ink text-mist" : "bg-card"}`}>{c.name}</button>
            ))}
          </div>
        </div>
        <div>
          <span className="label">{sizes.length === 1 ? "Price" : "Sizes and prices · tap the dot for the default"}</span>
          <ul className="flex flex-col gap-2">
            {sizes.map((s) => (
              <li key={s.key} className="line-in flex items-center gap-2">
                <button type="button" onClick={() => setSize(s.key, { isDefault: true })} aria-label={`Make ${s.name || "this size"} the default`} aria-pressed={s.isDefault}
                  className={`option-mark flex h-6 w-6 shrink-0 items-center justify-center rounded-full border-2 ${s.isDefault ? "border-ink bg-ink" : "border-ink/25"}`}>
                  {s.isDefault && <span className="h-2 w-2 rounded-full bg-mist" />}
                </button>
                <input value={s.name} onChange={(e) => setSize(s.key, { name: e.target.value })} placeholder="Size" aria-label="Size name" className="field min-w-0 flex-1" />
                <input value={s.price} onChange={(e) => setSize(s.key, { price: e.target.value })} inputMode="decimal" placeholder="₱" aria-label="Price" className="field w-28" />
                {!s.id && sizes.length > 1 && (
                  <button type="button" onClick={() => setSizes((l) => l.filter((x) => x.key !== s.key))} aria-label="Remove size" className="press flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-card"><CloseIcon className="h-4 w-4" /></button>
                )}
              </li>
            ))}
          </ul>
          <button type="button" className="mt-2 text-sm font-semibold" onClick={() => setSizes((l) => [...l, { name: "", price: "", isDefault: false, key: `new-${Date.now()}` }])}>+ Add a size</button>
        </div>
        <div>
          <span className="label">Add-ons customers can choose</span>
          {addons.length === 0 ? <p className="text-sm text-muted">No add-ons yet. Create them under Add-ons.</p> : (
            <div className="flex flex-wrap gap-2">
              {addons.map((a) => {
                const on = addonIds.includes(a.id);
                return (
                  <button key={a.id} type="button" aria-pressed={on} onClick={() => setAddonIds((l) => (on ? l.filter((x) => x !== a.id) : [...l, a.id]))}
                    className={`chip press rounded-full px-3.5 py-2 text-sm font-semibold ${on ? "bg-ink text-mist" : "bg-card"} ${a.active ? "" : "opacity-50"}`}>
                    <span className="inline-flex items-center gap-1.5">{on ? <CheckIcon className="h-3.5 w-3.5" /> : <PlusIcon className="h-3.5 w-3.5" />}{a.name} · {formatPeso(a.price)}</span>
                  </button>
                );
              })}
            </div>
          )}
        </div>
        <Toggle on={active} set={setActive} label="On the menu" />
        {error && <p role="alert" className="text-sm font-medium text-alert">{error}</p>}
      </div>
    </BottomSheet>
  );
}

function Toggle({ on, set, label }: { on: boolean; set: (v: boolean) => void; label: string }) {
  return (
    <button type="button" role="switch" aria-checked={on} onClick={() => set(!on)} className="flex items-center justify-between rounded-2xl bg-card px-4 py-3">
      <span className="font-semibold">{label}</span>
      <span className={`relative h-7 w-12 rounded-full transition-colors duration-200 ${on ? "bg-leaf" : "bg-ink/20"}`}>
        <span className={`absolute left-1 top-1 h-5 w-5 rounded-full bg-mist shadow transition-transform duration-200 [transition-timing-function:var(--ease-out)] ${on ? "translate-x-5" : ""}`} />
      </span>
    </button>
  );
}

function AddonSheet({ a, onClose }: { a: Addon | null; onClose: () => void }) {
  const [name, setName] = useState(a?.name ?? "");
  const [price, setPrice] = useState(a ? (a.price / 100).toString() : "");
  const [active, setActive] = useState(a?.active ?? true);
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();
  const toast = useToast();
  return (
    <BottomSheet title={a ? `Edit ${a.name}` : "New add-on"} onClose={onClose}
      footer={(close) => (
        <button className="btn-primary w-full" disabled={pending} onClick={() => start(async () => {
          let c: number;
          try { c = pesosToCentavos(price); } catch (e) { setError((e as Error).message); return; }
          const err = await saveAddon({ id: a?.id, name, price: c, active });
          if (err) { setError(err); return; }
          toast("Add-on saved"); close();
        })}>{pending ? "Saving…" : "Save add-on"}</button>
      )}>
      <div className="flex flex-col gap-3 px-5 pb-4">
        <label><span className="label">Name</span><input value={name} onChange={(e) => setName(e.target.value)} className="field" /></label>
        <label><span className="label">Price (₱)</span><input value={price} onChange={(e) => setPrice(e.target.value)} inputMode="decimal" className="field" /></label>
        <Toggle on={active} set={setActive} label="Offered" />
        {error && <p role="alert" className="text-sm font-medium text-alert">{error}</p>}
      </div>
    </BottomSheet>
  );
}
