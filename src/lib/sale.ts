import type { HouseholdData } from "./store";

export type SaleEntry =
  | { kind: "box"; key: string; boxId: string; number: number; location: string | null; title: string; count: number }
  | { kind: "item"; key: string; boxId: string; itemId: string; number: number; location: string | null; title: string };

/** Everything marked for sale: whole chests first, then single things whose chest is not itself for sale. */
export function saleList(d: Pick<HouseholdData, "boxes" | "items">): SaleEntry[] {
  const boxes = new Map(d.boxes.map((b) => [b.id, b]));
  const whole: SaleEntry[] = d.boxes.filter((b) => b.for_sale).map((b) => ({
    kind: "box", key: `box-${b.id}`, boxId: b.id, number: b.number, location: b.location,
    title: `Сундук №${b.number} целиком`, count: d.items.filter((i) => i.box_id === b.id).length,
  }));
  const single: SaleEntry[] = d.items.flatMap((i) => {
    const b = boxes.get(i.box_id);
    if (!i.for_sale || !b || b.for_sale) return [];
    return [{ kind: "item" as const, key: `item-${i.id}`, boxId: b.id, itemId: i.id, number: b.number, location: b.location, title: i.author ? `${i.name} — ${i.author}` : i.name }];
  });
  return [...whole, ...single];
}

const SOLD = "rozitta-sold";
/** Shows Rozitta bathing in gold; the overlay lives in the app shell, so it survives leaving the chest page. */
export function celebrateSale(what: string) {
  window.dispatchEvent(new CustomEvent<string>(SOLD, { detail: what }));
}
export function onSale(listener: (what: string) => void) {
  const handle = (e: Event) => listener((e as CustomEvent<string>).detail);
  window.addEventListener(SOLD, handle);
  return () => window.removeEventListener(SOLD, handle);
}
