import { createFileRoute, Link } from "@tanstack/react-router";
import { AppShell } from "@/components/AppShell";
import { saleList } from "@/lib/sale";
import type { HouseholdData } from "@/lib/store";
export const Route = createFileRoute("/sale")({
  head: () => ({ meta: [{ title: "На продажу · Топи Розитты" }, { name: "description", content: "Вещи и сундуки, отложенные на продажу." }, { property: "og:title", content: "На продажу · Топи Розитты" }, { property: "og:description", content: "Вещи и сундуки, отложенные на продажу." }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary" }] }),
  component: () => <AppShell>{(d) => <SalePage d={d} />}</AppShell>,
});
function SalePage({ d }: { d: HouseholdData }) {
  const list = saleList(d);
  return <div className="space-y-4 pt-3"><h1 className="font-display text-2xl">На продажу</h1><p className="text-sm text-muted-foreground">Откройте сундук, чтобы отметить продажу. Объявления на Авито размещаются отдельно.</p>
    {!list.length && <p className="rounded-2xl bg-card p-5">Пока ничего. В сундуке откройте «Расхламление» и отметьте весь лот или отдельные вещи.</p>}
    {list.map((x) => <Link key={x.key} to="/box/$id" params={{ id: x.boxId }} className="block space-y-1 rounded-2xl border border-warning/40 bg-card p-4"><p className="font-semibold">💰 {x.title}</p><p className="text-sm text-muted-foreground">Сундук №{x.number}{x.location ? ` · ${x.location}` : ""}{x.kind === "box" ? ` · ${x.count} вещей` : ""}</p></Link>)}
    <Link to="/wardrobe" className="block text-primary underline">Одежда на продажу — в гардеробе</Link>
  </div>;
}
