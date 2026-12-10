import { useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { type HouseholdData, setSale, sellItem, deleteBox, getHousehold } from "@/lib/store";
import { celebrateSale } from "@/lib/sale";
import { Button } from "./ui/button";

export function SaleControls({ d, token, boxId, disabled, onChanged }: { d: HouseholdData; token: string; boxId: string; disabled?: boolean; onChanged?: (fresh: HouseholdData) => void }) {
  const box = d.boxes.find((b) => b.id === boxId);
  const qc = useQueryClient();
  const [busy, setBusy] = useState(false);
  const [expanded, setExpanded] = useState(false);
  if (!box) return null;
  const items = d.items.filter((i) => i.box_id === boxId);
  const act = async (run: () => Promise<unknown>, sold?: string) => {
    setBusy(true);
    try {
      await run();
      const fresh = await getHousehold({ data: { token } });
      qc.setQueryData(["household", token], fresh);
      await qc.invalidateQueries({ queryKey: ["trash", token] });
      onChanged?.(fresh);
      if (sold) celebrateSale(sold); else toast.success("Метка сохранена");
    } catch (e) { toast.error((e as Error).message); }
    finally { setBusy(false); }
  };
  return <section className="space-y-3 rounded-2xl bg-card p-4">
    <h2 className="font-semibold">💰 Расхламление</h2>
    <p className="text-sm text-muted-foreground">Отметка не заменяет группу или метку темы. Продажа одной вещи оставит сундук на месте.</p>
    {disabled && <p className="text-sm text-warning">Сначала сохраните правки сундука. Действия ниже работают с сохранёнными вещами.</p>}
    <div className="flex flex-wrap gap-2">
      <Button variant={box.for_sale ? "secondary" : "outline"} disabled={disabled || busy} onClick={() => act(() => setSale({ data: { token, box: boxId, on: !box.for_sale } }))}>{box.for_sale ? "Снять «На продажу» со всего сундука" : "Весь сундук — на продажу"}</Button>
      {box.for_sale && <Button disabled={disabled || busy} onClick={() => { if (confirm(`Продан весь сундук №${box.number}? Он уйдёт в корзину вместе с содержимым. Его можно восстановить.`)) void act(() => deleteBox({ data: { token, id: boxId } }), `Сундук №${box.number} продан целиком`); }}>Продан целиком</Button>}
      <Button variant="ghost" onClick={() => setExpanded(!expanded)}>{expanded ? "Скрыть вещи" : "Выбрать отдельные вещи"}</Button>
    </div>
    {expanded && <div className="space-y-2">{!items.length && <p className="text-sm">В сундуке пока нет вещей.</p>}{items.map((i) => <div key={i.id} className="space-y-2 border-t border-border pt-2"><p className="break-words font-medium">{i.name}</p><div className="flex flex-wrap gap-2">
      <Button variant="outline" size="sm" disabled={disabled || busy} onClick={() => act(() => setSale({ data: { token, box: boxId, item: i.id, on: !i.for_sale } }))}>{i.for_sale ? "Снять метку" : "На продажу"}</Button>
      {i.for_sale && <Button size="sm" disabled={disabled || busy} onClick={() => { if (confirm(`Продана вещь «${i.name}»? Она уйдёт из списка. Остальные вещи и сундук останутся.`)) void act(() => sellItem({ data: { token, item: i.id } }), `Продано: ${i.name}`); }}>Продано</Button>}
    </div></div>)}</div>}
  </section>;
}
